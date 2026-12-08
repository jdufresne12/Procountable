import { z } from "zod"

// --- Lesson: what the model writes, and what you store ---
export const lessonBlockSchema = z.discriminatedUnion("type", [
    z.object({ type: z.literal("heading"), text: z.string() }),
    z.object({ type: z.literal("paragraph"), text: z.string() }),
    z.object({ type: z.literal("code"), language: z.string(), code: z.string() }),
    z.object({ type: z.literal("tip"), title: z.string(), text: z.string() }),
])
export const lessonSchema = z.object({ blocks: z.array(lessonBlockSchema).min(4).max(40) })

// --- Quiz: the model gives plain options and an index; your code assigns the ids ---
export const quizDraftSchema = z.object({
    questions: z.array(z.object({
        concept: z.string().describe("Which objective this tests, in a few words"),
        prompt: z.string(),
        options: z.array(z.string()).length(4),
        answerIndex: z.number().int().min(0).max(3),
        explanation: z.string().describe("Why the right answer is right"),
    })).min(3).max(25), // asked for QUIZ_POOL_SIZE in the prompt; the limits only stop broken output
})

export function toQuizQuestions(draft: z.infer<typeof quizDraftSchema>): QuizQuestion[] {
    return draft.questions.map((q, qi) => {
        const id = `q${qi + 1}`
        return {
            id,
            concept: q.concept,
            prompt: q.prompt,
            options: q.options.map((text, oi) => ({ id: `${id}-${"abcd"[oi]}`, text })),
            answerId: `${id}-${"abcd"[q.answerIndex]}`,
            explanation: q.explanation,
        }
    })
}

// --- Resources: the model only picks from real search results, by index ---
export const resourcePickSchema = z.object({
    picks: z.array(z.object({
        index: z.number().int().min(0).describe("Index of the search result in the list"),
        kind: z.enum(["video", "article", "practice", "docs"]),
        note: z.string().max(140).describe("One line on why it helps with this section"),
    })).min(1).max(5),
})

export type Candidate = { title: string; url: string; content: string }

export function toResources(picks: z.infer<typeof resourcePickSchema>, candidates: Candidate[]): LessonResource[] {
    const seen = new Set<number>()
    return picks.picks
        .filter((p) => p.index < candidates.length && !seen.has(p.index) && seen.add(p.index))
        .map((p) => ({
            title: candidates[p.index].title,
            url: candidates[p.index].url,
            kind: p.kind,
            meta: p.note, // shown as the resource's subtitle
            note: p.note
        }))
}
