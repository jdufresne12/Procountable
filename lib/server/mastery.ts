import "server-only"
import { and, eq, inArray, isNotNull, isNull } from "drizzle-orm"
import type { UIMessage } from "ai"
import { db } from "@/db"
import { masteryChecks, plans, redoItems, sections } from "@/db/schema"
import { todayIn } from "@/lib/dates"
import { firstReviewOn } from "@/lib/plans/redo"

/**
 * What the mastery interview and grader need, for the user's current section on its check step.
 * Returns null otherwise (not theirs, not current, not on check, plan not active, or checks turned off).
 * Takes userId so the chat route's onEnd can run without a session.
 */
export async function getSectionForCheck(userId: string, sectionId: string) {
    const section = await db.query.sections.findFirst({
        where: { id: sectionId, plan: { userId } },
        columns: { id: true, planId: true, title: true, summary: true, objectives: true, status: true, currentStep: true, lesson: true, checkMessages: true },
        with: { plan: { columns: { name: true, goal: true, rules: true, lifecycle: true, timezone: true } } },
    })
    if (!section || section.status !== "current" || section.currentStep !== "check") return null
    if (section.plan.lifecycle !== "active" || !section.plan.rules.masteryCheck) return null

    const draft = await db.query.planDrafts.findFirst({ where: { planId: section.planId }, columns: { intake: true } })

    return {
        id: section.id,
        planId: section.planId,
        title: section.title,
        summary: section.summary,
        objectives: section.objectives,
        lesson: section.lesson ?? [],
        messages: section.checkMessages ?? [],
        planName: section.plan.name,
        planGoal: section.plan.goal,
        timezone: section.plan.timezone,
        level: draft?.intake.level ?? "some",
    }
}
export type SectionForCheck = NonNullable<Awaited<ReturnType<typeof getSectionForCheck>>>

// Save the interview after each reply. Only while the section is still on its check step.
// sections has no userId, so ownership goes through the plan.
export async function saveCheckMessages(userId: string, sectionId: string, messages: UIMessage[]) {
    await db
        .update(sections)
        .set({ checkMessages: messages })
        .where(
            and(
                eq(sections.id, sectionId),
                inArray(sections.planId, db.select({ id: plans.id }).from(plans).where(eq(plans.userId, userId))),
                eq(sections.status, "current"),
                eq(sections.currentStep, "check"),
            ),
        )
}

// The interview as plain text turns, for mastery_checks.transcript and the grader
export function toTranscript(messages: UIMessage[]) {
    return messages
        .map((m) => ({
            role: m.role === "user" ? ("user" as const) : ("ai" as const),
            text: m.parts.map((p) => (p.type === "text" ? p.text : "")).join(""),
        }))
        .filter((t) => t.text.trim())
}

/**
 * Saves a graded interview in one transaction:
 * 1. Claims the interview: clears checkMessages, only if it's still there. A second click finds nothing and stops.
 * 2. Inserts the mastery_checks row.
 * 3. Adds each gap to the redo queue (skipping objectives already queued and unresolved).
 * Returns false if another request already recorded it. Completing the section is the caller's job.
 */
export async function recordMasteryResult(
    userId: string,
    section: SectionForCheck,
    result: { outcome: MasteryOutcome; rubric: RubricItem[] },
) {
    return db.transaction(async (tx) => {
        const [claimed] = await tx
            .update(sections)
            .set({ checkMessages: null })
            .where(
                and(
                    eq(sections.id, section.id),
                    eq(sections.status, "current"),
                    eq(sections.currentStep, "check"),
                    isNotNull(sections.checkMessages),
                ),
            )
            .returning({ id: sections.id })
        if (!claimed) return false

        await tx.insert(masteryChecks).values({
            userId,
            sectionId: section.id,
            outcome: result.outcome,
            rubric: result.rubric,
            transcript: toTranscript(section.messages),
        })

        const gaps = result.rubric.filter((r) => r.level === "gap")
        if (gaps.length) {
            const open = await tx
                .select({ concept: redoItems.concept })
                .from(redoItems)
                .where(and(eq(redoItems.sectionId, section.id), isNull(redoItems.questionId), isNull(redoItems.resolvedAt)))
            const queued = new Set(open.map((o) => o.concept))
            const reviewOn = firstReviewOn(todayIn(section.timezone))

            const fresh = gaps.filter((g) => !queued.has(g.objective))
            if (fresh.length)
                await tx.insert(redoItems).values(
                    fresh.map((g) => ({
                        userId,
                        planId: section.planId,
                        sectionId: section.id,
                        concept: g.objective,
                        prompt: g.note,
                        nextReviewOn: reviewOn,
                    })),
                )
        }
        return true
    })
}
