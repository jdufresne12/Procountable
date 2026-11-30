import { z } from "zod"
import type { Intake } from "@/lib/ai/intake"

export const outlineSectionSchema = z.object({
    title: z.string().min(3).max(80),
    summary: z.string().min(10).max(200).describe("One sentence on what this section covers"),
    week: z.number().int().min(1).describe("Which week of the plan this section falls in, starting at 1"),
    minutes: z.number().int().min(30).max(600).describe("Total study minutes for this section"),
    objectives: z
        .array(z.string())
        .min(2)
        .max(5)
        .describe("Concrete things the learner can do after this section. The mastery check tests these."),
})

export const outlineSchema = z.object({
    name: z.string().min(3).max(60).describe("Short plan name"),
    goal: z.string().describe("One or two sentences: the goal and what done looks like"),
    weeks: z.number().int().min(1).max(26),
    fits: z.boolean().describe("False if the goal can't realistically be met in the time given"),
    fitNote: z.string().nullable().describe("When fits is false: one sentence on what was cut or what would fit"),
    sections: z.array(outlineSectionSchema).min(2).max(20),
})

export type Outline = z.infer<typeof outlineSchema>
export type OutlineSection = z.infer<typeof outlineSectionSchema>

// Checks Zod can't express. Returns plain-English problems the model can fix.
export function checkOutline(outline: Outline, intake: Intake): string[] {
    const problems: string[] = []
    const budget = intake.hoursPerWeek * 60

    if (outline.fits && outline.weeks !== intake.weeks)
        problems.push(`The plan has ${outline.weeks} weeks, but the user asked for ${intake.weeks}.`)

    for (const s of outline.sections)
        if (s.week > outline.weeks)
            problems.push(`"${s.title}" is in week ${s.week}, but the plan only has ${outline.weeks} weeks.`)

    for (let w = 1; w <= outline.weeks; w++) {
        const minutes = outline.sections.filter((s) => s.week === w).reduce((sum, s) => sum + s.minutes, 0)
        if (minutes === 0) problems.push(`Week ${w} has no sections.`)
        if (minutes > budget) problems.push(`Week ${w} has ${minutes} minutes, over the ${budget}-minute weekly budget.`)
    }

    return problems
}