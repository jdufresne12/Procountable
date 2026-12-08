import "server-only"
import { cache } from "react"
import { clerkClient, currentUser } from "@clerk/nextjs/server"
import { db } from "@/db"
import { todayIn, type Weekday } from "@/lib/dates"
import { currentStreak, streakAfterStudy, streakSchema, type Streak } from "@/lib/plans/streak"

const DEFAULT_TIMEZONE = "America/New_York" // same default as plans.timezone

function parseStreak(value: unknown): Streak | null {
    const parsed = streakSchema.safeParse(value)
    return parsed.success ? parsed.data : null
}

/** Study days across the user's active plans (paused plans don't count), plus a time zone. */
async function getStudySchedule(userId: string) {
    const rows = await db.query.plans.findMany({
        where: { userId, lifecycle: "active" },
        columns: { studyDays: true, timezone: true },
    })
    const studyDays = [...new Set(rows.flatMap((r) => r.studyDays))] as Weekday[]
    return { studyDays, timezone: rows[0]?.timezone ?? DEFAULT_TIMEZONE }
}

/**
 * Count today as a study day. Call after a step really moved (not on a repeat click).
 * Never throws: a Clerk hiccup must not fail the progress action that called it.
 */
export async function recordStudyDay(userId: string, timezone: string) {
    try {
        const client = await clerkClient()
        const user = await client.users.getUser(userId)
        const prev = parseStreak(user.publicMetadata.streak)
        const { studyDays } = await getStudySchedule(userId)
        const next = streakAfterStudy(prev, todayIn(timezone), studyDays)
        if (prev && prev.count === next.count && prev.lastDay === next.lastDay) return

        await client.users.updateUserMetadata(userId, { publicMetadata: { streak: next } })
    } catch (err) {
        console.error("Streak update failed", err)
    }
}

/** The signed-in user's streak for display (top nav). Null when signed out. */
export const getStreak = cache(async () => {
    const user = await currentUser()
    if (!user) return null
    const { studyDays, timezone } = await getStudySchedule(user.id)
    return currentStreak(parseStreak(user.publicMetadata.streak), todayIn(timezone), studyDays)
})
