"use server"

import { z } from "zod"
import { redirect } from "next/navigation"
import { requireUserId } from "@/lib/server/auth"
import { abandonDraft, createDraft, getDraft, saveDraftOutline } from "@/lib/server/drafts"
import { intakeSchema } from "@/lib/ai/intake"
import { checkOutline, outlineSchema, outlineSectionSchema, type Outline } from "@/lib/ai/outline"
import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { db } from "@/db"
import { plans, sections, scheduleEntries, planDrafts } from "@/db/schema"
import { addDays, isTimeZone, todayIn } from "@/lib/dates"
import { buildSchedule } from "@/lib/plans/schedule"
import { planRulesSchema } from "@/lib/plans/rules"
import { inngest } from "@/lib/inngest/client"
import { queueSectionGeneration } from "@/lib/inngest/queue"
import { starterIds } from "@/lib/plans/starters"
import { getActivePlanColors } from "@/lib/server/plans"
import { nextPlanColor } from "@/lib/plan-colors"

type SaveResult = { ok: true; outline: Outline } | { ok: false; problems: string[] }

// Optional starter goal id from the dashboard's example chips; anything else is ignored
const starterSchema = z.enum(starterIds).optional().catch(undefined)

export async function startDraft(formData?: FormData) {
    const starter = starterSchema.parse(formData?.get("starter") ?? undefined)
    const id = await createDraft()
    redirect(`/your-plans/new?draft=${id}${starter ? `&starter=${starter}` : ""}`)
}

export async function discardDraft(draftId: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
    await requireUserId()
    const id = z.uuid().safeParse(draftId)
    if (!id.success) return { ok: false, error: "Draft not found." }

    // false = not the user's draft, or already discarded/committed (e.g. a double click): nothing to do
    await abandonDraft(id.data)
    revalidatePath("/your-plans")
    revalidatePath("/your-plans/new")
    revalidatePath("/")
    return { ok: true }
}

// ______OUTLINE/DRAFTING______

export async function saveOutline(draftId: string, input: unknown): Promise<SaveResult> {
    const userId = await requireUserId()
    const id = z.uuid().parse(draftId)

    const outline = outlineSchema.safeParse(input)
    if (!outline.success) return { ok: false, problems: ["The outline didn't match the expected shape."] }

    const draft = await getDraft(id)
    if (!draft) return { ok: false, problems: ["Draft not found."] }

    const intake = intakeSchema.safeParse(draft.intake)
    if (!intake.success) return { ok: false, problems: ["Intake isn't complete yet."] }

    const problems = checkOutline(outline.data, intake.data)
    if (problems.length) return { ok: false, problems }

    await saveDraftOutline(userId, id, outline.data)
    return { ok: true, outline: outline.data }
}

const sectionEditSchema = outlineSectionSchema.pick({ title: true, summary: true })

export async function updateOutlineSection(draftId: string, index: number, input: unknown): Promise<SaveResult> {
    const userId = await requireUserId()
    const id = z.uuid().parse(draftId)
    const edit = sectionEditSchema.safeParse(input)
    if (!edit.success) return { ok: false, problems: ["Title or summary is too short or too long."] }

    const draft = await getDraft(id)
    if (!draft?.draft || !draft.draft.sections[index]) return { ok: false, problems: ["Section not found."] }

    const sections = draft.draft.sections.map((s, i) => (i === index ? { ...s, ...edit.data } : s))
    const outline = { ...draft.draft, sections }
    await saveDraftOutline(userId, id, outline)
    return { ok: true, outline }
}


// ______COMMIT/CREATE______

const commitSchema = z.object({
    rules: planRulesSchema,
    timezone: z.string().refine(isTimeZone, "Unknown time zone"),
})

class AlreadyCommitted extends Error { }

export async function commitDraft(draftId: string, input: unknown): Promise<{ ok: false; error: string }> {
    const userId = await requireUserId()
    const id = z.uuid().parse(draftId)

    const body = commitSchema.safeParse(input)
    if (!body.success) return { ok: false, error: "Those plan settings aren't valid." }

    const draft = await getDraft(id)
    if (!draft) return { ok: false, error: "Draft not found." }

    // Already committed (double click, back button): just go to the plan
    if (draft.status === "committed" && draft.planId) redirect(`/your-plans/${draft.planId}`)

    const intake = intakeSchema.safeParse(draft.intake)
    const outline = outlineSchema.safeParse(draft.draft)
    if (!intake.success || !outline.success) return { ok: false, error: "Finish the draft before committing." }

    const { rules, timezone } = body.data
    const startDate = todayIn(timezone)
    const endDate = addDays(startDate, outline.data.weeks * 7 - 1)
    const planId = crypto.randomUUID()
    // Code picks the colour: the first one the user's active plans aren't already using
    const color = nextPlanColor(await getActivePlanColors(userId))

    const schedule = buildSchedule({
        sections: outline.data.sections.map((s, i) => ({ number: i + 1, week: s.week, minutes: s.minutes })),
        startDate,
        weeks: outline.data.weeks,
        studyDays: intake.data.studyDays,
        hoursPerWeek: intake.data.hoursPerWeek,
    })

    let queuedIds: string[] = []
    try {
        await db.transaction(async (tx) => {
            await tx.insert(plans).values({
                id: planId,
                userId,
                name: outline.data.name,
                color,
                goal: outline.data.goal,
                startDate,
                endDate,
                hoursPerWeek: intake.data.hoursPerWeek,
                studyDays: intake.data.studyDays,
                timezone,
                rules,
            })

            const inserted = await tx
                .insert(sections)
                .values(outline.data.sections.map((s, i) => ({
                    planId,
                    number: i + 1,
                    title: s.title,
                    summary: s.summary,
                    week: s.week,
                    minutes: s.minutes,
                    objectives: s.objectives,
                    status: i === 0 ? ("current" as const) : ("locked" as const),
                    currentStep: i === 0 ? ("learn" as const) : null,
                })))
                .returning({ id: sections.id, number: sections.number })

            const sectionIdByNumber = new Map(inserted.map((s) => [s.number, s.id]))
            queuedIds = [sectionIdByNumber.get(1), sectionIdByNumber.get(2)].filter((id): id is string => Boolean(id))

            await tx.insert(scheduleEntries).values(schedule.map((e) => ({
                userId,
                planId,
                sectionId: sectionIdByNumber.get(e.sectionNumber)!,
                date: e.date,
                minutes: e.minutes,
                step: e.step,
            })))

            // Claim the draft LAST, and only if it's still "outlined".
            // If another click got here first, this updates nothing and we roll everything back.
            const [claimed] = await tx
                .update(planDrafts)
                .set({ status: "committed", planId })
                .where(and(eq(planDrafts.id, id), eq(planDrafts.userId, userId), eq(planDrafts.status, "outlined")))
                .returning({ id: planDrafts.id })

            if (!claimed) throw new AlreadyCommitted()
        })
    } catch (error) {
        if (error instanceof AlreadyCommitted) {
            const latest = await getDraft(id)
            if (latest?.planId) redirect(`/your-plans/${latest.planId}`)
        }
        throw error
    }

    // Generate first sections content
    if (queuedIds.length > 0) {
        try {
            await queueSectionGeneration(userId, queuedIds)
        } catch (error) {
            // The plan is saved either way. The section page offers "Generate lesson" if this never arrives.
            console.error("Couldn't queue section generation", error)
        }
    }

    revalidatePath("/")
    revalidatePath("/your-plans")
    redirect(`/your-plans/${planId}`)
}