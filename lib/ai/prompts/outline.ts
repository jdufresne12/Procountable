import type { Intake } from "@/lib/ai/intake"
import type { Outline } from "@/lib/ai/outline"

export function outlineSystemPrompt(intake: Intake) {
    const budget = intake.hoursPerWeek * 60

    return `
        You design learning plans for Procountable.

        The learner:
        ${JSON.stringify(intake, null, 2)}

        Rules:
        - The plan lasts ${intake.weeks} weeks. Each week's sections add up to at most ${budget} minutes.
        - Sections run 60 to 240 minutes and go in learning order. Every week has at least one section.
        - Match their level: "new" starts from fundamentals, "comfortable" skips them.
        - Objectives are concrete and testable: "Explain...", "Design...", "Estimate...". Never "Understand...".
        - The last section should get them to what they said done looks like.
        - If the goal can't fit, still give the best plan for the time, set fits to false, and say in fitNote what was cut.
    `
}

export function outlineUserPrompt(opts: { note?: string; feedback?: string[]; previous: Outline | null }) {
    const parts = ["Draft the plan."]

    if (opts.note && opts.previous)
        parts.push(
            `Revise this outline. Change what the request asks for and keep the rest.\n` +
            `Request: ${opts.note}\n` +
            `Outline: ${JSON.stringify(opts.previous)}`,
        )

    if (opts.feedback?.length)
        parts.push(`Your last attempt failed these checks. Fix every one:\n- ${opts.feedback.join("\n- ")}`)

    return parts.join("\n\n")
}