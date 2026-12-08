import "server-only"
import { and, asc, eq, gte, inArray, lt, lte, min, count } from "drizzle-orm"
import { db } from "@/db"
import { scheduleEntries } from "@/db/schema"
import { addDays, mondayOf, todayIn, weekdayOf } from "@/lib/dates"
import { getSectionSteps, lessonHref, planHref, planProgress } from "@/lib/helpers"
import { requireUserId } from "./auth"
import { getDrafts } from "./drafts"
import { countDueRedo } from "./redo"

const DEFAULT_TIME_ZONE = "America/New_York"
const DRAFTS_SHOWN = 3 // in "needs attention"; the rest are behind "See all drafts"

export const stepNames: Record<LessonStep, string> = { learn: "Learn", practice: "Practice", check: "Mastery check" }

// One chip on the calendar / one row in Today: a plan's section step on one day (its entries summed)
export type DashboardSession = {
    key: string
    planId: string
    planName: string
    color: PlanColor
    sectionNumber: number | null
    sectionTitle: string
    step: LessonStep
    minutes: number
    done: boolean
    href: string | null // null when the section is still locked
}

/**
 * Everything the dashboard shows, computed in code from plans, sections and schedule_entries.
 * Only active plans count towards today, the calendar and missed sessions; paused ones are listed
 * under "needs attention" (their sessions move when they resume).
 *
 * @param weekOffset - 0 for this week, -1 for last week, 1 for next week, …
 */
export async function getDashboard(weekOffset: number) {
    const userId = await requireUserId()

    const draftsPromise = getDrafts()

    const redoDuePromise = countDueRedo() // started early, like drafts
    const plans = await db.query.plans.findMany({
        where: { userId, lifecycle: { ne: "completed" } },
        orderBy: { createdAt: "desc" },
        columns: { id: true, name: true, color: true, lifecycle: true, timezone: true, pausedOn: true, rules: true },
        with: {
            sections: {
                orderBy: { number: "asc" },
                columns: { id: true, number: true, title: true, status: true, currentStep: true, contentStatus: true },
            },
        },
    })

    const active = plans.filter((p) => p.lifecycle === "active")
    const paused = plans.filter((p) => p.lifecycle === "paused")

    // Users have no time zone setting; plans store the browser's at commit. Newest active plan wins.
    const timeZone = (active[0] ?? plans[0])?.timezone ?? DEFAULT_TIME_ZONE
    const today = todayIn(timeZone)
    const monday = addDays(mondayOf(today), weekOffset * 7)
    const sunday = addDays(monday, 6)

    const activeIds = active.map((p) => p.id)
    const byPlan = new Map(active.map((p) => [p.id, p]))

    const [entries, missed, upcoming] = activeIds.length
        ? await Promise.all([
            // This week's entries, plus today's if the calendar is showing another week
            db
                .select({
                    planId: scheduleEntries.planId,
                    date: scheduleEntries.date,
                    minutes: scheduleEntries.minutes,
                    done: scheduleEntries.done,
                    step: scheduleEntries.step,
                    sectionId: scheduleEntries.sectionId,
                })
                .from(scheduleEntries)
                .where(
                    and(
                        eq(scheduleEntries.userId, userId),
                        inArray(scheduleEntries.planId, activeIds),
                        gte(scheduleEntries.date, monday < today ? monday : today),
                        lte(scheduleEntries.date, sunday > today ? sunday : today)
                    )
                )
                .orderBy(asc(scheduleEntries.date), asc(scheduleEntries.id)),
            // Unfinished sessions dated before today, per plan
            db
                .select({ planId: scheduleEntries.planId, count: count(), since: min(scheduleEntries.date) })
                .from(scheduleEntries)
                .where(
                    and(
                        eq(scheduleEntries.userId, userId),
                        inArray(scheduleEntries.planId, activeIds),
                        eq(scheduleEntries.done, false),
                        lt(scheduleEntries.date, today)
                    )
                )
                .groupBy(scheduleEntries.planId),
            // Next unfinished session from today on, per plan
            db
                .select({ planId: scheduleEntries.planId, next: min(scheduleEntries.date) })
                .from(scheduleEntries)
                .where(
                    and(
                        eq(scheduleEntries.userId, userId),
                        inArray(scheduleEntries.planId, activeIds),
                        eq(scheduleEntries.done, false),
                        gte(scheduleEntries.date, today)
                    )
                )
                .groupBy(scheduleEntries.planId),
        ])
        : [[], [], []]

    // ---- Group entries into sessions (plan + section + step + day) ----
    const sectionById = new Map(active.flatMap((p) => p.sections.map((s) => [s.id, s] as const)))

    function groupSessions(rows: typeof entries): DashboardSession[] {
        const groups = new Map<string, DashboardSession>()
        for (const e of rows) {
            const plan = byPlan.get(e.planId)!
            const section = e.sectionId ? sectionById.get(e.sectionId) : undefined
            const key = `${e.date}-${e.planId}-${e.sectionId ?? "none"}-${e.step}`
            const existing = groups.get(key)
            if (existing) {
                existing.minutes += e.minutes
                existing.done &&= e.done
                continue
            }
            groups.set(key, {
                key,
                planId: plan.id,
                planName: plan.name,
                color: plan.color,
                sectionNumber: section?.number ?? null,
                sectionTitle: section?.title ?? "Study session",
                step: e.step,
                minutes: e.minutes,
                done: e.done,
                href: section && section.status !== "locked" ? lessonHref(plan.id, section.number) : null,
            })
        }
        return [...groups.values()]
    }

    const todaySessions = groupSessions(entries.filter((e) => e.date === today))

    // ---- Calendar ----
    const weekEntries = entries.filter((e) => e.date >= monday && e.date <= sunday)
    const days = Array.from({ length: 7 }, (_, i) => {
        const date = addDays(monday, i)
        return {
            date,
            weekday: weekdayOf(date),
            dayNumber: Number(date.slice(8)),
            isToday: date === today,
            sessions: groupSessions(weekEntries.filter((e) => e.date === date)),
        }
    })
    const weekMinutes = {
        planned: weekEntries.reduce((sum, e) => sum + e.minutes, 0),
        done: weekEntries.reduce((sum, e) => sum + (e.done ? e.minutes : 0), 0),
    }
    const weekPlanIds = new Set(weekEntries.map((e) => e.planId))

    // ---- Active plan cards ----
    const nextByPlan = new Map(upcoming.map((u) => [u.planId, u.next]))
    const activePlans = active.map((p) => {
        const progress = planProgress(p.sections, p.rules.masteryCheck)
        const current = progress.current ? p.sections.find((s) => s.number === progress.current!.number)! : null
        return {
            id: p.id,
            name: p.name,
            color: p.color,
            href: planHref(p.id),
            percent: progress.percent,
            total: progress.total,
            current,
            masteryCheck: p.rules.masteryCheck,
            nextDate: nextByPlan.get(p.id) ?? null,
            todayMinutes: todaySessions.filter((s) => s.planId === p.id && !s.done).reduce((sum, s) => sum + s.minutes, 0),
        }
    })

    // ---- Up next: most unfinished minutes today, else the soonest next session ----
    const candidates = activePlans.filter((p) => p.current)
    const busiestToday = [...candidates].sort((a, b) => b.todayMinutes - a.todayMinutes)[0]
    const soonest = [...candidates].sort((a, b) => (a.nextDate ?? "9999").localeCompare(b.nextDate ?? "9999"))[0]
    const upNextPlan = busiestToday?.todayMinutes ? busiestToday : soonest

    const upNext = upNextPlan?.current
        ? {
            planId: upNextPlan.id,
            planName: upNextPlan.name,
            percent: upNextPlan.percent,
            total: upNextPlan.total,
            todayMinutes: upNextPlan.todayMinutes,
            nextDate: upNextPlan.nextDate,
            section: upNextPlan.current,
            steps: getSectionSteps(upNextPlan.current, upNextPlan.masteryCheck),
            href: lessonHref(upNextPlan.id, upNextPlan.current.number),
        }
        : null

    // ---- Needs attention ----
    const [drafts, redoDue] = await Promise.all([draftsPromise, redoDuePromise])
    const attention: AttentionItem[] = [
        ...missed
            .filter((m) => m.count > 0)
            .map((m): AttentionItem => {
                const plan = activePlans.find((p) => p.id === m.planId)!
                return {
                    kind: "missed",
                    planId: m.planId,
                    planName: plan.name,
                    count: m.count,
                    since: m.since!,
                    href: plan.current ? lessonHref(plan.id, plan.current.number) : plan.href,
                }
            }),
        ...activePlans
            .filter((p) => p.current?.contentStatus === "failed")
            .map((p): AttentionItem => ({
                kind: "failed",
                planId: p.id,
                planName: p.name,
                sectionNumber: p.current!.number,
                sectionTitle: p.current!.title,
                href: lessonHref(p.id, p.current!.number),
            })),
        ...(redoDue > 0 ? [{ kind: "redo", count: redoDue, href: "/redo" } as const] : []),
        ...paused.map((p): AttentionItem => ({ kind: "paused", planId: p.id, planName: p.name, pausedOn: p.pausedOn })),
        ...drafts
            .slice(0, DRAFTS_SHOWN)
            .map((d): AttentionItem => ({ kind: "draft", draftId: d.id, title: d.title, stage: d.stage, outlined: d.status === "outlined", href: d.href })),
        ...(drafts.length > DRAFTS_SHOWN ? [{ kind: "moreDrafts", count: drafts.length - DRAFTS_SHOWN } as const] : []),
    ]

    return {
        timeZone,
        today,
        hasPlans: plans.length > 0,
        latestDraft: drafts[0] ?? null, // for the empty state: someone with a draft but no plans yet
        attention,
        upNext,
        todaySessions,
        week: {
            offset: weekOffset,
            monday,
            days,
            minutes: weekMinutes,
            legend: active.filter((p) => weekPlanIds.has(p.id)).map((p) => ({ id: p.id, name: p.name, color: p.color })),
        },
        activePlans,
    }
}

export type AttentionItem =
    | { kind: "missed"; planId: string; planName: string; count: number; since: string; href: string }
    | { kind: "failed"; planId: string; planName: string; sectionNumber: number; sectionTitle: string; href: string }
    | { kind: "paused"; planId: string; planName: string; pausedOn: string | null }
    | { kind: "draft"; draftId: string; title: string; stage: string; outlined: boolean; href: string }
    | { kind: "moreDrafts"; count: number }
    | { kind: "redo"; count: number; href: string }

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>
export type DashboardUpNext = NonNullable<Dashboard["upNext"]>
export type DashboardWeek = Dashboard["week"]
export type DashboardPlan = Dashboard["activePlans"][number]
