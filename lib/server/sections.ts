import "server-only"
import { cache } from "react"
import { eq } from "drizzle-orm"
import { db } from "@/db"
import { sections } from "@/db/schema"
import { requireUserId } from "./auth"
import { defaultRound, roundQuestions, shuffleOptions } from "@/lib/plans/quiz"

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

    // Only the current round's questions leave the server, with their options shuffled for this round.
    // The rest of the pool (and its answers) stays here, so retries are still new questions.
    const { masteryChecks, quiz, quizRound, ...rest } = section
    const round = quizRound ?? defaultRound(quiz)
    return {
        ...rest,
        quiz: roundQuestions(quiz, round).map((q) => shuffleOptions(q, round.startedAt)),
        quizRoundKey: round.startedAt, // changes on retry, so the quiz remounts with fresh state
        mastery: masteryChecks[0] ?? null,
    }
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

/**
 * What the section tutor needs: the lesson, objectives, resource titles and the user's quiz misses.
 * Returns null for locked sections or lessons that aren't ready, so the tutor can't preview locked content.
 * Takes userId (like getSectionForGeneration) so the route checks auth once and passes it in.
 */
export async function getSectionForTutor(userId: string, sectionId: string) {
    const section = await db.query.sections.findFirst({
        where: { id: sectionId, plan: { userId } },
        columns: { id: true, title: true, summary: true, objectives: true, status: true, contentStatus: true, lesson: true, resources: true, quiz: true },
        with: { plan: { columns: { id: true, name: true, goal: true } } },
    })
    if (!section || section.status === "locked" || section.contentStatus !== "ready") return null

    const [draft, wrong] = await Promise.all([
        db.query.planDrafts.findFirst({ where: { planId: section.plan.id }, columns: { intake: true } }),
        db.query.quizAttempts.findMany({
            where: { sectionId, userId, correct: false },
            columns: { questionId: true, choiceId: true },
        }),
    ])

    // Only questions the user has already answered wrong. The quiz showed them the explanation, so
    // the tutor can talk about these. Unanswered questions (and their answers) never reach the model.
    const missedIds = new Set(wrong.map((w) => w.questionId))
    const misses = section.quiz
        .filter((q) => missedIds.has(q.id))
        .map((q) => ({
            prompt: q.prompt,
            concept: q.concept,
            picked: wrong.filter((w) => w.questionId === q.id).map((w) => q.options.find((o) => o.id === w.choiceId)?.text ?? "?"),
            answer: q.options.find((o) => o.id === q.answerId)?.text ?? "",
            explanation: q.explanation,
        }))

    return {
        title: section.title,
        summary: section.summary,
        objectives: section.objectives,
        lesson: section.lesson ?? [],
        resourceTitles: section.resources.map((r) => r.title),
        planName: section.plan.name,
        planGoal: section.plan.goal,
        level: draft?.intake.level ?? "some",
        misses,
    }
}
export type SectionForTutor = NonNullable<Awaited<ReturnType<typeof getSectionForTutor>>>

export async function setContentStatus(sectionId: string, status: "pending" | "generating" | "failed", error: string | null = null) {
    await db.update(sections).set({ contentStatus: status, contentError: error }).where(eq(sections.id, sectionId))
}

export async function saveSectionContent(sectionId: string, content: { lesson: LessonBlock[]; resources: LessonResource[]; quiz: QuizQuestion[] }) {
    await db
        .update(sections)
        .set({ ...content, quizRound: null, contentStatus: "ready", contentError: null }) // new pool, so start from the default round
        .where(eq(sections.id, sectionId))
}