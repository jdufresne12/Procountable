"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { requireUserId } from "@/lib/server/auth"
import { answerRedoItem, rateRedoItem } from "@/lib/server/redo"

type ReviewResult =
    | { ok: true; resolved: boolean; nextReviewOn: string; correct?: boolean; answerId?: string; explanation?: string }
    | { ok: false; error: string }

const itemIdSchema = z.number().int().positive()

// Not revalidating /redo here: the card shows its feedback first, and the page reloads on "Next"
function refresh() {
    revalidatePath("/")
    revalidatePath("/your-plans", "layout")
}

export async function answerRedo(itemId: unknown, choiceId: unknown): Promise<ReviewResult> {
    await requireUserId()
    const id = itemIdSchema.safeParse(itemId)
    const choice = z.string().max(20).safeParse(choiceId)
    if (!id.success || !choice.success) return { ok: false, error: "Invalid answer." }

    const result = await answerRedoItem(id.data, choice.data)
    if (!result) return { ok: false, error: "This item isn't due for review." }
    refresh()
    return { ok: true, ...result }
}

export async function rateRedo(itemId: unknown, gotIt: unknown): Promise<ReviewResult> {
    await requireUserId()
    const id = itemIdSchema.safeParse(itemId)
    const rating = z.boolean().safeParse(gotIt)
    if (!id.success || !rating.success) return { ok: false, error: "Invalid rating." }

    const result = await rateRedoItem(id.data, rating.data)
    if (!result) return { ok: false, error: "This item isn't due for review." }
    refresh()
    return { ok: true, ...result }
}
