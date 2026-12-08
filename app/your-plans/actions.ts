"use server"

import { z } from "zod"
import { planColor } from "@/db/schema"
import { revalidatePath } from "next/cache"
import { requireUserId } from "@/lib/server/auth"
import { inngest } from "@/lib/inngest/client"
import { getSectionForGeneration, setContentStatus } from "@/lib/server/sections"
import { deletePlan as deletePlanRow, pausePlan as pausePlanRow, resumePlan as resumePlanRow, updatePlanSettings } from "@/lib/server/plans"
import { completeSection, getSectionForProgress } from "@/lib/server/progress"

type Result = { ok: true } | { ok: false; error: string }

// Plan ids are text (seeded plans have readable ids), so not z.uuid()
const planIdSchema = z.string().min(1).max(100)

function refresh(planId: string) {
    revalidatePath(`/your-plans/${planId}`, "layout")
    revalidatePath("/your-plans")
    revalidatePath("/")
}

export async function retrySectionContent(sectionId: string) {
    const userId = await requireUserId()
    const id = z.uuid().parse(sectionId)

    const section = await getSectionForGeneration(userId, id)
    if (!section || section.contentStatus === "ready" || section.contentStatus === "generating")
        return

    await setContentStatus(id, "pending")
    await inngest.send({ name: "section/generate", data: { sectionId: id, userId } })
}

export async function pausePlan(planId: unknown): Promise<Result> {
    await requireUserId()
    const id = planIdSchema.safeParse(planId)
    if (!id.success) return { ok: false, error: "Plan not found." }

    // false = not the user's plan, or not active (already paused by an earlier click): nothing to do
    await pausePlanRow(id.data)
    refresh(id.data)
    return { ok: true }
}

export async function resumePlan(planId: unknown): Promise<Result> {
    await requireUserId()
    const id = planIdSchema.safeParse(planId)
    if (!id.success) return { ok: false, error: "Plan not found." }

    await resumePlanRow(id.data)
    refresh(id.data)
    return { ok: true }
}

export async function deletePlan(planId: unknown): Promise<Result> {
    await requireUserId()
    const id = planIdSchema.safeParse(planId)
    if (!id.success) return { ok: false, error: "Plan not found." }

    const deleted = await deletePlanRow(id.data)
    if (!deleted) return { ok: false, error: "Plan not found. It may already be deleted." }

    // Not the plan's own pages: they're gone. The button navigates to /your-plans.
    revalidatePath("/your-plans")
    revalidatePath("/")
    return { ok: true }
}

const settingsSchema = z.object({
    name: z.string().trim().min(1, "Give the plan a name.").max(80, "Keep the name under 80 characters."),
    color: z.enum(planColor.enumValues),
    masteryCheck: z.boolean(),
    allowSkipping: z.boolean(),
    reminderTime: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/)]), // "" = no reminders
})

export async function savePlanSettings(planId: unknown, input: unknown): Promise<Result> {
    await requireUserId()
    const id = planIdSchema.safeParse(planId)
    if (!id.success) return { ok: false, error: "Plan not found." }
    const parsed = settingsSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." }

    const { name, color, masteryCheck, allowSkipping, reminderTime } = parsed.data
    const result = await updatePlanSettings(id.data, {
        name,
        color,
        rules: { masteryCheck, allowSkipping, reminderTime: reminderTime || null },
    })
    if (!result) return { ok: false, error: "Plan not found." }

    // Mastery check turned off while the current section was on its check step: it already passed
    // practice, so complete it instead of leaving it on a tab that no longer shows.
    if (result.stuckSectionId) {
        const section = await getSectionForProgress(result.stuckSectionId)
        if (section) await completeSection(section)
    }

    refresh(id.data)
    return { ok: true } // the form navigates back to the plan page
}
