import "server-only"
import { cache } from "react"
import { and, eq, sql } from "drizzle-orm"
import { db } from "@/db"
import { planDrafts, plans, scheduleEntries, sections } from "@/db/schema"
import { addDays, todayIn } from "@/lib/dates"
import { resumeShiftDays } from "@/lib/plans/schedule"
import type { PlanRules } from "@/lib/plans/rules"
import { requireUserId } from "./auth"
import { stepLabels, scheduleLabel } from "@/lib/helpers"

/**
 * Plan fields + a light list of every section (no lesson content).
 * Shared by the plan page, the section page, and generateMetadata.
 *
 * @param {string} planId - ID of the plan
 * @returns {PlanSummary} The plan with light sections, or undefined if missing / not the user's
 */
export const getPlanSummary = cache(async (planId: string) => {
    const userId = await requireUserId()
    const row = await db.query.plans.findFirst({
        where: { id: planId, userId },
        with: {
            sections: {
                orderBy: { number: "asc" },
                columns: { lesson: false, quiz: false, quizRound: false, resources: false },
                with: {
                    masteryChecks: {
                        orderBy: { takenOn: "desc" },
                        limit: 1,
                        columns: { outcome: true, takenOn: true }
                    },
                }
            },
        },
    })
    if (!row) return undefined

    return {
        ...row,
        sections: row.sections.map(({ masteryChecks, ...section }) => ({
            ...section,
            mastery: masteryChecks[0] ?? null
        }))
    }
})

/**
 * Plan page sidebar data: open redo items and the next few scheduled sessions.
 *
 * @param {string} planId - ID of the plan
 * @returns {PlanActivity}
 */
export const getPlanActivity = cache(async (planId: string) => {
    const userId = await requireUserId()
    const row = await db.query.plans.findFirst({
        where: { id: planId, userId },
        columns: { id: true, timezone: true },
        with: {
            redoItems: {
                where: { resolvedAt: { isNull: true } },
                orderBy: { nextReviewOn: "asc" },
                with: { section: { columns: { number: true } } },
            },
            scheduleEntries: {
                where: { done: false },
                orderBy: { date: "asc" },
                limit: 3,
                with: { section: { columns: { title: true } } },
            },
        },
    })
    if (!row) return { upcoming: [], redo: [] }

    return {
        upcoming: row.scheduleEntries.map((e) => ({
            id: e.id,
            date: e.date,
            minutes: e.minutes,
            label: e.section && e.step ? `${e.section.title}: ${stepLabels[e.step]}` : "Study session",
        })),
        redo: row.redoItems.map((r) => ({
            id: r.id,
            prompt: r.prompt,
            section: r.section?.number ?? null,
            nextReviewOn: r.nextReviewOn,
            due: r.nextReviewOn <= todayIn(row.timezone),
        })),
    }
})


/**
 * All of the user's plans (shaped for plan cards on /your-plans).
 *
 * @returns {PlanListItem[]}
 */
export const getPlans = cache(async () => {
    const userId = await requireUserId()
    const rows = await db.query.plans.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        with: {
            sections: {
                orderBy: { number: "asc" },
                columns: { number: true, title: true, status: true, currentStep: true },
                with: {
                    masteryChecks: { orderBy: { takenOn: "desc" }, limit: 1, columns: { outcome: true } },
                },
            },
            redoItems: { where: { resolvedAt: { isNull: true } }, columns: { id: true } },
            scheduleEntries: {
                where: { done: false },
                orderBy: { date: "asc" },
                limit: 1,
                with: { section: { columns: { title: true } } },
            },
        },
    })

    return rows.map(({ sections, redoItems, scheduleEntries, ...plan }) => {
        const next = scheduleEntries[0]
        return {
            ...plan,
            sections: sections.map(({ masteryChecks, ...s }) => ({ ...s, mastery: masteryChecks[0] ?? null })),
            redoCount: redoItems.length,
            next: next ? { date: next.date, label: scheduleLabel(next) } : null,
        }
    })
})

/**
 * Users plans formatted for the Navbar.
 * Utilizes the getPlans() DAL to avoid unnecessary calls to the DB (cache)
 * 
 * @returns {NavPlan[]}
 */
export const getNavPlans = cache(async () => {
    const plans = await getPlans()
    return plans.map(({ id, name, color, sections, lifecycle }) => ({
        id,
        name,
        color,
        lifecycle,
        sections: sections.map(({ number, title, status }) => ({
            number,
            title,
            status
        })),
    }))
})

// _____ WRITES _____

/**
 * Active → paused. Conditional on `lifecycle = 'active'`, so a second click does nothing.
 *
 * @returns true if this call paused the plan
 */
/**
 * Permanently deletes a plan. The database cascades to its sections, quiz attempts, mastery checks,
 * schedule entries and redo items. The draft that created it is set to `set null` instead, so it's
 * deleted here too (it holds the intake chat).
 * Returns false if it's not the user's plan or was already deleted (e.g. a double click).
 */
export async function deletePlan(planId: string) {
    const userId = await requireUserId()
    return db.transaction(async (tx) => {
        // Draft first: deleting the plan would set its planId to null, and then it couldn't be found.
        // Filtered by userId too, so another user's plan id matches nothing.
        await tx.delete(planDrafts).where(and(eq(planDrafts.planId, planId), eq(planDrafts.userId, userId)))

        const [deleted] = await tx
            .delete(plans)
            .where(and(eq(plans.id, planId), eq(plans.userId, userId)))
            .returning({ id: plans.id })
        return !!deleted
    })
}

export async function pausePlan(planId: string) {
    const userId = await requireUserId()
    const plan = await db.query.plans.findFirst({ where: { id: planId, userId }, columns: { timezone: true } })
    if (!plan) return false

    const [paused] = await db
        .update(plans)
        .set({ lifecycle: "paused", pausedOn: todayIn(plan.timezone) })
        .where(and(eq(plans.id, planId), eq(plans.userId, userId), eq(plans.lifecycle, "active")))
        .returning({ id: plans.id })
    return !!paused
}

/**
 * Paused → active. Pushes every unfinished session and the end date forward by the
 * pause length rounded up to whole weeks (see resumeShiftDays), in one transaction.
 *
 * @returns true if this call resumed the plan
 */
export async function resumePlan(planId: string) {
    const userId = await requireUserId()
    return db.transaction(async (tx) => {
        const plan = await tx.query.plans.findFirst({
            where: { id: planId, userId, lifecycle: "paused" },
            columns: { pausedOn: true, endDate: true, timezone: true },
        })
        if (!plan) return false

        const today = todayIn(plan.timezone)
        const shift = plan.pausedOn ? resumeShiftDays(plan.pausedOn, today) : 0

        const [resumed] = await tx
            .update(plans)
            .set({ lifecycle: "active", pausedOn: null, endDate: addDays(plan.endDate, shift) })
            .where(and(eq(plans.id, planId), eq(plans.userId, userId), eq(plans.lifecycle, "paused")))
            .returning({ id: plans.id })
        if (!resumed) return false // another click got here first

        if (shift > 0)
            await tx
                .update(scheduleEntries)
                .set({ date: sql`${scheduleEntries.date} + ${shift}::int` }) // date + integer = date in Postgres
                .where(and(eq(scheduleEntries.planId, planId), eq(scheduleEntries.userId, userId), eq(scheduleEntries.done, false)))
        return true
    })
}

/**
 * Name, color and rules. None of these change the schedule.
 *
 * @returns undefined if the plan isn't the user's; otherwise the id of the current section
 *   when it's sitting on a check step that this edit just turned off (the caller completes it).
 */
export async function updatePlanSettings(
    planId: string,
    settings: { name: string; color: PlanColor; rules: PlanRules }
) {
    const userId = await requireUserId()
    const [updated] = await db
        .update(plans)
        .set(settings)
        .where(and(eq(plans.id, planId), eq(plans.userId, userId)))
        .returning({ id: plans.id })
    if (!updated) return undefined

    if (settings.rules.masteryCheck) return { stuckSectionId: null }
    const [stuck] = await db
        .select({ id: sections.id })
        .from(sections)
        .where(and(eq(sections.planId, planId), eq(sections.status, "current"), eq(sections.currentStep, "check")))
    return { stuckSectionId: stuck?.id ?? null }
}

// _____ TYPES _____
export type PlanSummary = NonNullable<Awaited<ReturnType<typeof getPlanSummary>>>
export type PlanSection = PlanSummary["sections"][number]
export type PlanActivity = Awaited<ReturnType<typeof getPlanActivity>>
export type PlanListItem = Awaited<ReturnType<typeof getPlans>>[number]
export type NavPlan = Awaited<ReturnType<typeof getNavPlans>>