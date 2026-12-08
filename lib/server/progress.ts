import "server-only"
import { and, asc, desc, eq, gt } from "drizzle-orm"
import { db } from "@/db"
import { plans, quizAttempts, scheduleEntries, sections } from "@/db/schema"
import { todayIn } from "@/lib/dates"
import { queueSectionGeneration } from "@/lib/inngest/queue"
import { scoreQuiz, type Step } from "@/lib/plans/progress"
import { defaultRound, pickRound } from "@/lib/plans/quiz"
import { addQuizMiss } from "./redo"
import { requireUserId } from "./auth"

export async function getSectionForProgress(sectionId: string) {
    const userId = await requireUserId()
    return db.query.sections.findFirst({
        where: { id: sectionId, plan: { userId } },
        columns: { id: true, planId: true, number: true, status: true, currentStep: true, quiz: true, quizRound: true },
        with: { plan: { columns: { rules: true, timezone: true, lifecycle: true } } }
    })
}
export type ProgressSection = NonNullable<Awaited<ReturnType<typeof getSectionForProgress>>>

// Move the current section from one step to the next.
// Returns true only if this call moved it (false on a repeat click or a race).
export async function advanceStep(sectionId: string, from: Step, to: Step) {
    let didMove = false
    await db.transaction(async (tx) => {
        const [moved] = await tx
            .update(sections)
            .set({ currentStep: to })
            .where(and(eq(sections.id, sectionId), eq(sections.status, "current"), eq(sections.currentStep, from)))
            .returning({ id: sections.id })

        if (moved) {
            didMove = true
            await tx
                .update(scheduleEntries)
                .set({ done: true })
                .where(and(eq(scheduleEntries.sectionId, sectionId), eq(scheduleEntries.step, from)))
        }
    })
    return didMove
}

// Returns true only if this call completed it (false if an earlier click already did).
export async function completeSection(section: ProgressSection, opts: { skipReason?: string } = {}) {
    const userId = await requireUserId()
    const toQueue: string[] = []
    let didComplete = false

    await db.transaction(async (tx) => {
        const [done] = await tx
            .update(sections)
            .set({
                status: "done",
                currentStep: null,
                ...(opts.skipReason !== undefined && { skippedAt: new Date(), skipReason: opts.skipReason || null }),
            })
            .where(and(eq(sections.id, section.id), eq(sections.status, "current")))
            .returning({ id: sections.id })

        if (!done) return // an earlier click already completed it
        didComplete = true

        await tx.update(scheduleEntries).set({ done: true }).where(eq(scheduleEntries.sectionId, section.id))

        // The next two sections: one to unlock, one to prepare ahead
        const upcoming = await tx
            .select({ id: sections.id, contentStatus: sections.contentStatus })
            .from(sections)
            .where(and(eq(sections.planId, section.planId), gt(sections.number, section.number)))
            .orderBy(asc(sections.number))
            .limit(2)

        if (upcoming[0]) {
            await tx.update(sections).set({ status: "current", currentStep: "learn" }).where(eq(sections.id, upcoming[0].id))
            for (const s of upcoming) if (s.contentStatus === "pending" || s.contentStatus === "failed") toQueue.push(s.id)
        } else {
            // That was the last section
            await tx
                .update(plans)
                .set({ lifecycle: "completed", completedOn: todayIn(section.plan.timezone) })
                .where(eq(plans.id, section.planId))
        }
    })

    // After the commit, so the job finds the rows (same rule as milestone 6)
    await queueSectionGeneration(userId, toQueue)
    return didComplete
}

// The round being answered right now: the saved one, or the default first round
function currentRound(section: ProgressSection) {
    return section.quizRound ?? defaultRound(section.quiz)
}

async function getAttempts(sectionId: string, userId: string, afterAttemptId = 0) {
    return db
        .select({ id: quizAttempts.id, questionId: quizAttempts.questionId, correct: quizAttempts.correct })
        .from(quizAttempts)
        .where(and(eq(quizAttempts.userId, userId), eq(quizAttempts.sectionId, sectionId), gt(quizAttempts.id, afterAttemptId)))
        .orderBy(asc(quizAttempts.id)) // oldest first, so the newest answer wins
}

export async function recordAnswer(section: ProgressSection, questionId: string, choiceId: string) {
    const userId = await requireUserId()
    // Only questions in the current round can be answered
    if (!currentRound(section).questionIds.includes(questionId)) return null
    const question = section.quiz.find((q) => q.id === questionId)
    if (!question || !question.options.some((o) => o.id === choiceId)) return null

    const correct = question.answerId === choiceId
    await db.insert(quizAttempts).values({ userId, sectionId: section.id, questionId, choiceId, correct })
    // Every miss goes to the redo queue, even in a round the user goes on to pass
    if (!correct) await addQuizMiss(userId, { id: section.id, planId: section.planId, timezone: section.plan.timezone }, question)
    return { correct }
}

// Grades the current round only: its questions, answered since the round started
export async function getQuizScore(section: ProgressSection) {
    const userId = await requireUserId()
    const round = currentRound(section)
    const attempts = await getAttempts(section.id, userId, round.afterAttemptId)
    return scoreQuiz(round.questionIds, attempts)
}

// Start a new practice round with different questions from the pool (no AI call)
export async function startQuizRound(section: ProgressSection) {
    const userId = await requireUserId()
    const attempts = await getAttempts(section.id, userId)
    const current = currentRound(section)

    // Answers saved after this id belong to the new round. Read the newest id across the section,
    // so the watermark is right even if the user's own history is empty.
    const [latest] = await db
        .select({ id: quizAttempts.id })
        .from(quizAttempts)
        .where(eq(quizAttempts.sectionId, section.id))
        .orderBy(desc(quizAttempts.id))
        .limit(1)

    const round: QuizRound = {
        questionIds: pickRound(section.quiz, attempts, current),
        afterAttemptId: latest?.id ?? 0,
        startedAt: new Date().toISOString(),
    }
    await db.update(sections).set({ quizRound: round }).where(eq(sections.id, section.id))
}
