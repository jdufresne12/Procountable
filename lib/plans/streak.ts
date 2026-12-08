import { z } from "zod"
import { addDays, daysBetween, weekdayOf, type Weekday } from "@/lib/dates"

// Study streak rules (pure, no I/O). Stored per user in Clerk publicMetadata.streak.
//
// A streak is the number of study days in a row on which you finished at least one step.
// A "study day" is a day on the schedule of at least one active plan. Days off never break
// the streak, and today only counts against you once it's over. Studying on a day off still counts.

export const streakSchema = z.object({
    count: z.number().int().min(0),
    lastDay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})
export type Streak = z.infer<typeof streakSchema>

/** Was any study day skipped strictly between `from` and `to`? */
function missedStudyDay(from: string, to: string, studyDays: readonly Weekday[]) {
    const gap = daysBetween(from, to)
    if (gap <= 1 || studyDays.length === 0) return false
    if (gap > 7) return true // any 7 days in a row include every weekday
    for (let i = 1; i < gap; i++) {
        if (studyDays.includes(weekdayOf(addDays(from, i)))) return true
    }
    return false
}

/** The streak after finishing a step on `today`. Same day twice changes nothing. */
export function streakAfterStudy(prev: Streak | null, today: string, studyDays: readonly Weekday[]): Streak {
    if (!prev) return { count: 1, lastDay: today }
    if (prev.lastDay >= today) return prev // already counted today (or a time zone moved "today" back)
    if (missedStudyDay(prev.lastDay, today, studyDays)) return { count: 1, lastDay: today }
    return { count: prev.count + 1, lastDay: today }
}

/** What to show right now: the live count, and whether today already counts. */
export function currentStreak(prev: Streak | null, today: string, studyDays: readonly Weekday[]) {
    if (!prev) return { count: 0, doneToday: false }
    if (prev.lastDay >= today) return { count: prev.count, doneToday: true }
    if (missedStudyDay(prev.lastDay, today, studyDays)) return { count: 0, doneToday: false }
    return { count: prev.count, doneToday: false }
}
