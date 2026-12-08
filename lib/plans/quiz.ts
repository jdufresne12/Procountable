// Practice rounds: the AI writes a pool of questions once; code picks a few for each round.
// Pure functions (no database), like progress.ts.

export const QUIZ_SIZE = 5 // questions per round
export const QUIZ_POOL_SIZE = 15 // questions the AI writes per section

// A section whose round was never started (null) uses this one. Every attempt counts toward it,
// which matches how quizzes worked before rounds existed.
export function defaultRound(pool: QuizQuestion[], size = QUIZ_SIZE): QuizRound {
    return { questionIds: spreadByConcept(pool, new Set(), size), afterAttemptId: 0, startedAt: "initial" }
}

export function roundQuestions(pool: QuizQuestion[], round: QuizRound) {
    return round.questionIds.map((id) => pool.find((q) => q.id === id)).filter((q) => q !== undefined)
}

/**
 * The questions for the next round.
 * - Questions not in the current round first, then ones never answered, then the ones seen longest ago.
 * - Spread across concepts, starting with the concepts missed in the current round,
 *   so a failed topic comes back with a different question.
 *
 * @param attempts this user's answers on the section, oldest first
 */
export function pickRound(
    pool: QuizQuestion[],
    attempts: { id: number; questionId: string; correct: boolean }[],
    current: QuizRound,
    size = QUIZ_SIZE,
    random = Math.random,
): string[] {
    const inCurrent = new Set(current.questionIds)

    // Latest answer per question: where it sits in history, and whether this round's answer was wrong
    const lastSeen = new Map<string, number>()
    const missedNow = new Set<string>()
    attempts.forEach((a, i) => {
        lastSeen.set(a.questionId, i)
        if (a.id > current.afterAttemptId && inCurrent.has(a.questionId)) {
            if (a.correct) missedNow.delete(a.questionId)
            else missedNow.add(a.questionId)
        }
    })
    const missedConcepts = new Set(pool.filter((q) => missedNow.has(q.id)).map((q) => q.concept))

    // Lower is better: [in the current round, last seen (-1 = never), random tie-break]
    const rank = new Map(pool.map((q) => [q.id, [inCurrent.has(q.id) ? 1 : 0, lastSeen.get(q.id) ?? -1, random()]]))
    const sorted = [...pool].sort((a, b) => {
        const [x, y] = [rank.get(a.id)!, rank.get(b.id)!]
        return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
    })

    return spreadByConcept(sorted, missedConcepts, size)
}

// Take one question per concept in turn (missed concepts first), keeping each concept's order
function spreadByConcept(ordered: QuizQuestion[], firstConcepts: Set<string>, size: number) {
    const byConcept = new Map<string, QuizQuestion[]>()
    for (const q of ordered) byConcept.set(q.concept, [...(byConcept.get(q.concept) ?? []), q])

    const queues = [...byConcept.entries()]
        .sort(([a], [b]) => Number(firstConcepts.has(b)) - Number(firstConcepts.has(a)))
        .map(([, qs]) => qs)

    const picked: string[] = []
    while (picked.length < size && queues.some((q) => q.length)) {
        for (const queue of queues) {
            const next = queue.shift()
            if (next && picked.length < size) picked.push(next.id)
        }
    }
    return picked
}

/**
 * The same question with its options in a shuffled order. The same seed always gives the same order,
 * so a reload doesn't move the answers. Option ids don't change, so grading is unaffected.
 */
export function shuffleOptions(question: QuizQuestion, seed: string): QuizQuestion {
    const rand = seededRandom(`${seed}:${question.id}`)
    const options = [...question.options]
    for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1))
        ;[options[i], options[j]] = [options[j], options[i]]
    }
    return { ...question, options }
}

// Small seeded random number generator (FNV-1a hash into mulberry32). Not for security, just a stable shuffle.
function seededRandom(seed: string) {
    let h = 2166136261
    for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
    return () => {
        h = (h + 0x6d2b79f5) | 0
        let t = Math.imul(h ^ (h >>> 15), 1 | h)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}
