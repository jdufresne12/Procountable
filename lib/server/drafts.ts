import "server-only"
import { cache } from "react"
import { and, desc, eq, inArray, sql } from "drizzle-orm"
import type { UIMessage } from "ai"
import { db } from "@/db"
import { planDrafts } from "@/db/schema"
import { requireUserId } from "./auth"
import { intakeFields, missingIntakeFields, type Intake } from "../ai/intake"
import { Outline } from "../ai/outline"

export const createDraft = async () => {
    const userId = await requireUserId()
    const [row] = await db
        .insert(planDrafts)
        .values({ userId })
        .returning({ id: planDrafts.id })
    return row.id
}

export const getDraft = cache(async (draftId: string) => {
    const userId = await requireUserId()
    const row = await db.query.planDrafts.findFirst({
        where: { id: draftId, userId }
    })

    return row
})

export const saveDraftMessages = async (userId: string, draftId: string, messages: UIMessage[]) => {
    await db
        .update(planDrafts)
        .set({ messages })
        .where(
            and(
                eq(planDrafts.id, draftId),
                eq(planDrafts.userId, userId)
            )
        )
}

export const mergeDraftIntake = async (userId: string, draftId: string, patch: Partial<Intake>) => {
    const [row] = await db
        .update(planDrafts)
        // Postgres jsonb merge: existing intake || new fields
        .set({ intake: sql`${planDrafts.intake} || ${JSON.stringify(patch)}::text::jsonb` })
        .where(
            and(
                eq(planDrafts.id, draftId),
                eq(planDrafts.userId, userId),
            )
        )
        .returning({ intake: planDrafts.intake })

    if (!row) throw new Error("Draft not found")
    return row.intake
}

export const saveDraftOutline = async (userId: string, draftId: string, outline: Outline) => {
    await db
        .update(planDrafts)
        .set({ draft: outline, status: "outlined" })
        .where(and(eq(planDrafts.id, draftId), eq(planDrafts.userId, userId)))
}

// Drafts still in progress: the intake chat or the outline review
const OPEN_STATUSES = ["intake", "outlined"] as const

export type DraftListItem = {
    id: string
    title: string
    stage: string
    status: (typeof OPEN_STATUSES)[number]
    updatedAt: Date
    href: string
}

/**
 * Unfinished drafts, newest first. Drafts with no messages are left out: clicking Start makes one
 * even if the user never types, and those have nothing to come back to.
 */
export const getDrafts = cache(async (): Promise<DraftListItem[]> => {
    const userId = await requireUserId()
    const rows = await db
        .select({
            id: planDrafts.id,
            status: planDrafts.status,
            intake: planDrafts.intake,
            name: sql<string | null>`${planDrafts.draft}->>'name'`,
            updatedAt: planDrafts.updatedAt,
        })
        .from(planDrafts)
        .where(
            and(
                eq(planDrafts.userId, userId),
                inArray(planDrafts.status, [...OPEN_STATUSES]),
                sql`jsonb_array_length(${planDrafts.messages}) > 0`
            )
        )
        .orderBy(desc(planDrafts.updatedAt))

    return rows.map((r) => {
        const answered = intakeFields.length - missingIntakeFields(r.intake).length
        const status = r.status as DraftListItem["status"]
        return {
            id: r.id,
            title: r.name ?? r.intake.goal ?? "Untitled draft",
            stage:
                status === "outlined"
                    ? "Outline ready to review"
                    : `Answering questions · ${answered} of ${intakeFields.length}`,
            status,
            updatedAt: r.updatedAt,
            href: `/your-plans/new?draft=${r.id}`,
        }
    })
})

// Soft delete: the row stays, marked abandoned. Only open drafts can be discarded (a committed one is a plan).
export const abandonDraft = async (draftId: string) => {
    const userId = await requireUserId()
    const rows = await db
        .update(planDrafts)
        .set({ status: "abandoned" })
        .where(
            and(
                eq(planDrafts.id, draftId),
                eq(planDrafts.userId, userId),
                inArray(planDrafts.status, [...OPEN_STATUSES])
            )
        )
        .returning({ id: planDrafts.id })
    return rows.length > 0
}
