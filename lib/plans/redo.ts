// Redo queue spacing. Pure functions (no database). Dates are YYYY-MM-DD strings (rule 5).
import { addDays } from "@/lib/dates"

// Days until the next review after each successful one: 1, then 3, then 7, then 14, then resolved
export const REDO_STEPS = [1, 3, 7, 14]

// A new item (or a missed one) comes back tomorrow
export function firstReviewOn(today: string) {
    return addDays(today, REDO_STEPS[0])
}

/**
 * Where an item goes after a review.
 * Remembered: move one step along the schedule, or resolve after the last step.
 * Forgot: back to the start.
 */
export function nextReview(stage: number, remembered: boolean, today: string) {
    if (!remembered) return { stage: 0, nextReviewOn: firstReviewOn(today), resolved: false }
    const next = stage + 1
    if (next >= REDO_STEPS.length) return { stage: next, nextReviewOn: today, resolved: true }
    return { stage: next, nextReviewOn: addDays(today, REDO_STEPS[next]), resolved: false }
}
