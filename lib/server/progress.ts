import "server-only"
import { and, asc, eq, gt } from "drizzle-orm"
import { db } from "@/db"
import { plans, quizAttempts, scheduleEntries, sections } from "@/db/schema"
import { todayIn } from "@/lib/dates"
import { queueSectionGeneration } from "@/lib/inngest/queue"
import { scoreQuiz, type Step } from "@/lib/plans/progress"
import { requireUserId } from "./auth"

export async function getSectionForProgress(sectionId: string) {
    const userId = await requireUserId()
    return db.query.sections.findFirst({
        where: { id: sectionId, plan: { userId } },
        columns: { id: true, planId: true, number: true, status: true, currentStep: true, quiz: true },
        with: { plan: { columns: { rules: true, timezone: true, lifecycle: true } } }
    })
}
export type ProgressSection = NonNullable<Awaited<ReturnType<typeof getSectionForProgress>>>

// Move the current section from one step to the next.
export async function advanceStep(sectionId: string, from: Step, to: Step) {
    await db.transaction(async (tx) => {
        const [moved] = await tx
            .update(sections)
            .set({ currentStep: to })
            .where(and(eq(sections.id, sectionId), eq(sections.status, "current"), eq(sections.currentStep, from)))
            .returning({ id: sections.id })

        if (moved)
            await tx
                .update(scheduleEntries)
                .set({ done: true })
                .where(and(eq(scheduleEntries.sectionId, sectionId), eq(scheduleEntries.step, from)))
    })
}

export async function completeSection(section: ProgressSection, opts: { skipReason?: string } = {}) {
    const userId = await requireUserId()
    const toQueue: string[] = []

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
}

export async function recordAnswer(section: ProgressSection, questionId: string, choiceId: string) {
    const userId = await requireUserId()
    const question = section.quiz.find((q) => q.id === questionId)
    if (!question || !question.options.some((o) => o.id === choiceId)) return null

    const correct = question.answerId === choiceId
    await db.insert(quizAttempts).values({ userId, sectionId: section.id, questionId, choiceId, correct })
    return { correct }
}

export async function getQuizScore(section: ProgressSection) {
    const userId = await requireUserId()
    const attempts = await db
        .select({ questionId: quizAttempts.questionId, correct: quizAttempts.correct })
        .from(quizAttempts)
        .where(and(eq(quizAttempts.userId, userId), eq(quizAttempts.sectionId, section.id)))
        .orderBy(asc(quizAttempts.id)) // oldest first, so the newest answer wins in scoreQuiz

    return scoreQuiz(section.quiz.map((q) => q.id), attempts)
}