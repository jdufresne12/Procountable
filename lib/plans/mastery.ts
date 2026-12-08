// Mastery interview rules. Pure functions (no database), like progress.ts and quiz.ts.
// The model asks questions and proposes a level per objective; these decide everything else.

export const MIN_QUESTIONS = 3
export const MAX_QUESTIONS = 5

// The first user message just starts the interview, so it isn't an answer
export const START_MESSAGE = "I'm ready to start."

// About one question per objective, between 3 and 5
export function interviewLength(objectiveCount: number) {
    return Math.min(MAX_QUESTIONS, Math.max(MIN_QUESTIONS, objectiveCount))
}

// How many questions the user has answered: every user message after the opening one
export function countAnswers(messages: { role: string }[]) {
    return Math.max(0, messages.filter((m) => m.role === "user").length - 1)
}

/**
 * The outcome from the per-objective levels:
 * no gaps = pass; gaps on fewer than half the objectives = pass with gaps; otherwise retry.
 */
export function masteryOutcome(levels: MasteryLevel[]): MasteryOutcome {
    const gaps = levels.filter((l) => l === "gap").length
    if (gaps === 0) return "pass"
    if (gaps < levels.length / 2) return "pass-with-gaps"
    return "retry"
}
