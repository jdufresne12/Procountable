// Date helpers that take an explicit time zone

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const
export type Weekday = (typeof WEEKDAYS)[number]

// All dates here are "YYYY-MM-DD" strings, handled in UTC so no time zone can shift them a day.
export function addDays(date: string, days: number) {
    const d = new Date(`${date}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() + days)
    return d.toISOString().slice(0, 10)
}

export function weekdayOf(date: string): Weekday {
    // getUTCDay: Sunday = 0. Shift so Monday = 0, matching WEEKDAYS.
    return WEEKDAYS[(new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7]
}

// Today's date where the user is, e.g. "2026-11-30". en-CA happens to format as YYYY-MM-DD.
export function todayIn(timeZone: string) {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
}

export function isTimeZone(value: string) {
    try {
        new Intl.DateTimeFormat("en-US", { timeZone: value })
        return true
    } catch {
        return false
    }
}

export function getCurrentWeek() {
    const today = new Date()
    const dayOfWeek = today.getDay()

    // Find Monday of the current week
    const monday = new Date(today)
    monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7))
    monday.setHours(0, 0, 0, 0)

    const week = Array.from({ length: 7 }, (_, i) => {
        const date = new Date(monday)
        date.setDate(monday.getDate() + i)
        return date
    })

    const formattedWeek = week.map(date => ({
        month: new Intl.DateTimeFormat("en-US", {
            month: "short",
        }).format(date),
        monthNumber: date.getMonth() + 1,
        day: new Intl.DateTimeFormat("en-US", {
            weekday: "short"
        }).format(date),
        dayNumber: date.getDate(),
        year: date.getFullYear()
    }))

    return formattedWeek
}

export function hourIn(date: Date, timeZone: string) {
    return Number(
        new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(date),
    )
}

export function getGreeting(date: Date, timeZone: string) {
    const hour = hourIn(date, timeZone)
    if (hour >= 5 && hour < 12) return "Good morning"
    if (hour >= 12 && hour < 17) return "Good afternoon"
    return "Good evening"
}

export function formatLongDate(date: Date, timeZone: string) {
    return date.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        timeZone,
    })
}

export function formatMinutes(total: number) {
    const h = Math.floor(total / 60)
    const m = total % 60
    if (h === 0) return `${m}m`
    if (m === 0) return `${h}h`
    return `${h}h ${m}m`
}

// Plan dates are stored as plain "YYYY-MM-DD" strings. Formatting them in UTC
// keeps the day from shifting depending on where the server runs.
const isoToDate = (iso: string) => new Date(`${iso}T00:00:00Z`)

/** "2026-12-23" → "Dec 23" (REMOVE ONCE MOCK DATA IS GONE) */
export function formatShortDate(iso: string) {
    return isoToDate(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
}

/** "2026-12-23" → "Dec 23" */
export function formatISOToShortDate(date: Date) {
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
}

/** "2026-11-12" → "Thu, Nov 12" */
export function formatDayLabel(iso: string) {
    return isoToDate(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })
}

/** Whole weeks between two ISO dates, at least 1 */
export function weeksBetween(startIso: string, endIso: string) {
    const days = (isoToDate(endIso).getTime() - isoToDate(startIso).getTime()) / 86_400_000
    return Math.max(1, Math.round(days / 7))
}
