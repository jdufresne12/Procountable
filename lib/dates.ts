// Date helpers that take an explicit time zone

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const
export type Weekday = (typeof WEEKDAYS)[number]

// All dates here are "YYYY-MM-DD" strings, handled in UTC so no time zone can shift them a day.
export function addDays(date: string, days: number) {
    const d = new Date(`${date}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() + days)
    return d.toISOString().slice(0, 10)
}

// Whole days from one date to another (negative if `to` is earlier)
export function daysBetween(from: string, to: string) {
    return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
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

// The Monday on or before a date (weeks run Mon–Sun, like WEEKDAYS)
export function mondayOf(date: string) {
    return addDays(date, -WEEKDAYS.indexOf(weekdayOf(date)))
}

/** "2026-12-07" → "Dec 7 – 13", or "Dec 28 – Jan 3" across months */
export function formatWeekRange(monday: string) {
    const sunday = addDays(monday, 6)
    const end = monday.slice(5, 7) === sunday.slice(5, 7) ? String(Number(sunday.slice(8))) : formatShortDate(sunday)
    return `${formatShortDate(monday)} – ${end}`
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

/** Elapsed time, so no time zone is needed: "just now", "5 min ago", "3 hours ago", "2 days ago", else "Dec 23" */
export function formatTimeAgo(date: Date, now = new Date()) {
    const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000)
    if (minutes < 1) return "just now"
    if (minutes < 60) return `${minutes} min ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`
    const days = Math.floor(hours / 24)
    if (days < 7) return days === 1 ? "yesterday" : `${days} days ago`
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}
