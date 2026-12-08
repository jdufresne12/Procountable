import "server-only"
import { and, eq, isNull } from "drizzle-orm"
import { db } from "@/db"
import { redoItems } from "@/db/schema"
import { todayIn } from "@/lib/dates"
import { lessonHref } from "@/lib/helpers"
import { firstReviewOn, nextReview } from "@/lib/plans/redo"
import { shuffleOptions } from "@/lib/plans/quiz"
import { requireUserId } from "./auth"

/**
 * A wrong quiz answer: queue the question for review tomorrow.
 * If it's already queued (or was resolved before), it starts over instead of being added twice.
 */
export async function addQuizMiss(
    userId: string,
    section: { id: string; planId: string; timezone: string },
    question: QuizQuestion,
) {
    const reviewOn = firstReviewOn(todayIn(section.timezone))
    await db
        .insert(redoItems)
        .values({
            userId,
            planId: section.planId,
            sectionId: section.id,
            questionId: question.id,
            concept: question.concept,
            prompt: question.prompt,
            nextReviewOn: reviewOn,
        })
        .onConflictDoUpdate({
            target: [redoItems.sectionId, redoItems.questionId],
            set: { stage: 0, nextReviewOn: reviewOn, resolvedAt: null },
        })
}

// One open item with what reviewing it needs. Only for the signed-in user.
async function getOpenItem(userId: string, itemId: number) {
    return db.query.redoItems.findFirst({
        where: { id: itemId, userId, resolvedAt: { isNull: true } },
        with: {
            plan: { columns: { timezone: true, lifecycle: true } },
            section: { columns: { quiz: true } },
        },
    })
}

function questionFor(item: { questionId: string | null; section: { quiz: QuizQuestion[] } | null }) {
    if (!item.questionId || !item.section) return undefined
    return item.section.quiz.find((q) => q.id === item.questionId)
}

/**
 * Open items due today or earlier (in each plan's own time zone), across active and completed plans.
 * Paused plans are left out: pausing is a break. A quiz item carries its question with shuffled
 * options and WITHOUT the answer; answerRedoItem checks it on the server.
 */
export async function getRedoQueue() {
    const userId = await requireUserId()
    const items = await db.query.redoItems.findMany({
        where: { userId, resolvedAt: { isNull: true } },
        orderBy: { nextReviewOn: "asc" },
        with: {
            plan: { columns: { id: true, name: true, color: true, timezone: true, lifecycle: true } },
            section: { columns: { number: true, title: true, quiz: true } },
        },
    })

    const open = items.filter((i) => i.plan.lifecycle !== "paused")
    const due = open.filter((i) => i.nextReviewOn <= todayIn(i.plan.timezone))

    return {
        later: open.length - due.length,
        due: due.map((i) => {
            const question = questionFor(i)
            const shuffled = question && shuffleOptions(question, `redo-${i.id}-${i.stage}`)
            return {
                id: i.id,
                concept: i.concept,
                prompt: i.prompt,
                planName: i.plan.name,
                planColor: i.plan.color,
                section: i.section ? { number: i.section.number, title: i.section.title, href: lessonHref(i.plan.id, i.section.number) } : null,
                // No answerId or explanation here: they come back from answerRedoItem after the pick
                question: shuffled ? { prompt: shuffled.prompt, options: shuffled.options } : null,
            }
        }),
    }
}
export type RedoQueue = Awaited<ReturnType<typeof getRedoQueue>>
export type RedoCard = RedoQueue["due"][number]

// How many items are due now, for the dashboard and plan page
export async function countDueRedo(planId?: string) {
    const userId = await requireUserId()
    const items = await db.query.redoItems.findMany({
        where: { userId, resolvedAt: { isNull: true }, ...(planId && { planId }) },
        columns: { nextReviewOn: true },
        with: { plan: { columns: { timezone: true, lifecycle: true } } },
    })
    return items.filter((i) => i.plan.lifecycle !== "paused" && i.nextReviewOn <= todayIn(i.plan.timezone)).length
}

// Moves the item along its schedule, only if no other request already did (stage is still what we read)
async function applyReview(userId: string, item: { id: number; stage: number }, remembered: boolean, timezone: string) {
    const next = nextReview(item.stage, remembered, todayIn(timezone))
    const [moved] = await db
        .update(redoItems)
        .set({ stage: next.stage, nextReviewOn: next.nextReviewOn, resolvedAt: next.resolved ? new Date() : null })
        .where(and(eq(redoItems.id, item.id), eq(redoItems.userId, userId), eq(redoItems.stage, item.stage), isNull(redoItems.resolvedAt)))
        .returning({ id: redoItems.id })
    return { moved: !!moved, resolved: next.resolved, nextReviewOn: next.nextReviewOn }
}

function isDue(item: { nextReviewOn: string; plan: { timezone: string } }) {
    return item.nextReviewOn <= todayIn(item.plan.timezone)
}

// A quiz item: grade the pick on the server, then move it along the schedule
export async function answerRedoItem(itemId: number, choiceId: string) {
    const userId = await requireUserId()
    const item = await getOpenItem(userId, itemId)
    if (!item || !isDue(item)) return null
    const question = questionFor(item)
    if (!question || !question.options.some((o) => o.id === choiceId)) return null

    const correct = question.answerId === choiceId
    const review = await applyReview(userId, item, correct, item.plan.timezone)
    return { correct, answerId: question.answerId, explanation: question.explanation, ...review }
}

// A gap item (or a quiz item whose question no longer exists): the user rates themselves
export async function rateRedoItem(itemId: number, gotIt: boolean) {
    const userId = await requireUserId()
    const item = await getOpenItem(userId, itemId)
    if (!item || !isDue(item) || questionFor(item)) return null
    return applyReview(userId, item, gotIt, item.plan.timezone)
}
