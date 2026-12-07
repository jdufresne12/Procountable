export type Step = "learn" | "practice" | "check"

export const PASS_SCORE = 0.6

// Grades quiz - in the order they happened: a later answer to the same question replaces an earlier one
export function scoreQuiz(questionIds: string[], attempts: { questionId: string; correct: boolean }[]) {
    const latest = new Map(attempts.map((a) => [a.questionId, a.correct]))
    const answered = questionIds.filter((id) => latest.has(id)).length
    const correct = questionIds.filter((id) => latest.get(id)).length
    return {
        answered,
        total: questionIds.length,
        score: questionIds.length ? correct / questionIds.length : 0
    }
}