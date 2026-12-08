import { addDays, mondayOf, weekdayOf } from "@/lib/dates"
import type { DashboardSession, DashboardWeek } from "@/lib/server/dashboard"

// Made-up sessions for the empty dashboard's calendar preview, by weekday (0 = Monday)
const sample: Record<number, { title: string; step: LessonStep; minutes: number }[]> = {
    0: [{ title: "Types and interfaces", step: "learn", minutes: 45 }],
    1: [{ title: "Types and interfaces", step: "practice", minutes: 30 }],
    3: [{ title: "Generics", step: "learn", minutes: 45 }],
    4: [{ title: "Generics", step: "practice", minutes: 30 }],
    5: [{ title: "Generics", step: "check", minutes: 20 }],
}

/**
 * This week, filled with sample sessions so the empty dashboard shows what the calendar does.
 * Days before today are marked done. Never links anywhere (href: null).
 */
export function previewWeek(today: string): DashboardWeek {
    const monday = mondayOf(today)
    return {
        offset: 0,
        monday,
        minutes: { planned: 0, done: 0 }, // hides the progress bar
        legend: [],
        days: Array.from({ length: 7 }, (_, i) => {
            const date = addDays(monday, i)
            return {
                date,
                weekday: weekdayOf(date),
                dayNumber: Number(date.slice(8)),
                isToday: date === today,
                sessions: (sample[i] ?? []).map(
                    (s, j): DashboardSession => ({
                        key: `preview-${i}-${j}`,
                        planId: "preview",
                        planName: "Sample plan",
                        color: "violet",
                        sectionNumber: null,
                        sectionTitle: s.title,
                        step: s.step,
                        minutes: s.minutes,
                        done: date < today,
                        href: null,
                    })
                ),
            }
        }),
    }
}
