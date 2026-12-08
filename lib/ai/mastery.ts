import { z } from "zod"

// --- Rubric: the model rates each objective by index; code attaches the objective text ---
export const rubricSchema = z.object({
    items: z.array(z.object({
        objectiveIndex: z.number().int().min(0).describe("Index of the objective in the numbered list"),
        level: z.enum(["strong", "solid", "gap"]),
        note: z.string().describe("1-2 sentences on why, quoting or paraphrasing what the learner said"),
    })),
})

/**
 * One rubric item per objective, in objective order. Returns null if the model skipped an objective,
 * so the caller can ask the user to try grading again instead of guessing a level.
 */
export function toRubric(output: z.infer<typeof rubricSchema>, objectives: string[]): RubricItem[] | null {
    const rubric: RubricItem[] = []
    for (let i = 0; i < objectives.length; i++) {
        const item = output.items.find((it) => it.objectiveIndex === i)
        if (!item) return null
        rubric.push({ objective: objectives[i], level: item.level, note: item.note })
    }
    return rubric
}
