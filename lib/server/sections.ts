import "server-only"
import { cache } from "react"
import { eq } from "drizzle-orm"
import { db } from "@/db"
import { sections } from "@/db/schema"
import { requireUserId } from "./auth"

/**
 * Full content for ONE section (lesson, quiz, resources, latest mastery result).
 * Returns undefined for locked sections, so locked content never leaves the server.
 *
 * @param {string} planId - ID of the Plan the section belongs to
 * @param {number} number - The section's number within the plan (1-based)
 */
export const getSection = cache(async (planId: string, number: number) => {
    const userId = await requireUserId()
    const plan = await db.query.plans.findFirst({
        where: { id: planId, userId },
        columns: { id: true },
        with: {
            sections: {
                where: { number },
                limit: 1,
                with: {
                    masteryChecks: {
                        orderBy: { takenOn: "desc" },
                        limit: 1,
                        columns: { outcome: true, rubric: true, takenOn: true }, // no transcript/userId
                    },
                },
            },
        },
    })

    const section = plan?.sections[0]
    if (!section || section.status === "locked") return undefined

    const { masteryChecks, ...rest } = section
    return { ...rest, mastery: masteryChecks[0] ?? null }
})
export type SectionContent = NonNullable<Awaited<ReturnType<typeof getSection>>>
export type MasteryResult = NonNullable<SectionContent["mastery"]>

export async function getSectionForGeneration(userId: string, sectionId: string) {
    const section = await db.query.sections.findFirst({
        where: { id: sectionId, plan: { userId } },
        with: { plan: { columns: { id: true, name: true, goal: true } } }
    })
    if (!section) return null

    // The learner's level lives on the drafter that created this plan
    const draft = await db.query.planDrafts.findFirst({
        where: { planId: section.plan.id },
        columns: { intake: true }
    })

    return {
        title: section.title,
        summary: section.summary,
        objectives: section.objectives,
        minutes: section.minutes,
        contentStatus: section.contentStatus,
        planName: section.plan.name,
        planGoal: section.plan.goal,
        level: draft?.intake.level ?? "some",
    }
}
export type SectionForGeneration = NonNullable<Awaited<ReturnType<typeof getSectionForGeneration>>>

export async function setContentStatus(sectionId: string, status: "pending" | "generating" | "failed", error: string | null = null) {
    await db.update(sections).set({ contentStatus: status, contentError: error }).where(eq(sections.id, sectionId))
}

export async function saveSectionContent(sectionId: string, content: { lesson: LessonBlock[]; resources: LessonResource[]; quiz: QuizQuestion[] }) {
    await db
        .update(sections)
        .set({ ...content, contentStatus: "ready", contentError: null })
        .where(eq(sections.id, sectionId))
}