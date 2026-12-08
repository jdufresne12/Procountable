import { addDays, daysBetween, weekdayOf, type Weekday } from "@/lib/dates"

type Step = "learn" | "practice" | "check"

export type ScheduleSection = { number: number; week: number; minutes: number }
export type PlannedEntry = { sectionNumber: number; date: string; minutes: number; step: Step }

// How each section's time splits across its three steps
const STEP_SHARE: [Step, number][] = [["learn", 0.5], ["practice", 0.3], ["check", 0.2]]

export function buildSchedule(opts: {
    sections: ScheduleSection[]
    startDate: string
    weeks: number
    studyDays: Weekday[]
    hoursPerWeek: number
}): PlannedEntry[] {
    const entries: PlannedEntry[] = []

    for (let week = 1; week <= opts.weeks; week++) {
        // Week 1 starts on startDate. A 7-day week contains each weekday exactly once.
        const days = Array.from({ length: 7 }, (_, i) => addDays(opts.startDate, (week - 1) * 7 + i))
            .filter((date) => opts.studyDays.includes(weekdayOf(date)))

        const dailyCap = Math.ceil((opts.hoursPerWeek * 60) / days.length)
        let dayIndex = 0
        let usedToday = 0

        for (const section of opts.sections.filter((s) => s.week === week)) {
            for (const [step, share] of STEP_SHARE) {
                let remaining = roundTo5(section.minutes * share)

                while (remaining > 0) {
                    const lastDay = dayIndex === days.length - 1
                    const room = lastDay ? remaining : dailyCap - usedToday
                    if (room <= 0) {
                        dayIndex++
                        usedToday = 0
                        continue
                    }
                    const chunk = Math.min(remaining, room)
                    entries.push({ sectionNumber: section.number, date: days[dayIndex], minutes: chunk, step })
                    remaining -= chunk
                    usedToday += chunk
                }
            }
        }
    }

    return entries
}

function roundTo5(minutes: number) {
    return Math.max(5, Math.round(minutes / 5) * 5)
}
// How far to push unfinished sessions after a pause: the pause length rounded UP to whole weeks,
// so every session stays on the same weekday (and therefore on one of the plan's study days).
export function resumeShiftDays(pausedOn: string, today: string) {
    const paused = daysBetween(pausedOn, today)
    return paused <= 0 ? 0 : Math.ceil(paused / 7) * 7
}
