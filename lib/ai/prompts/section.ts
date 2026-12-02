import type { SectionForGeneration } from "@/lib/server/sections"

function about(s: SectionForGeneration) {
    return `
        Plan: ${s.planName} — ${s.planGoal}
        Section: ${s.title} — ${s.summary}
        Learner level: ${s.level}
        Objectives:
        - ${s.objectives.join("\n- ")}
    `
}

export function lessonPrompt(s: SectionForGeneration) {
    const learnMinutes = Math.round(s.minutes * 0.5)
    return `
        You write lessons for Procountable.

        ${about(s)}

        Write a lesson someone can work through in about ${learnMinutes} minutes.
        - Cover every objective, in order. Use a heading per objective.
        - Short paragraphs. Concrete examples over definitions.
        - Aim for 10-20 blocks in total. Maximum is 40.
        - Use code blocks only when the topic involves code.
        - Add 1-3 tips with practical advice or common mistakes.
        - Match the learner's level: "new" means define every term.
    `
}

export function quizPrompt(s: SectionForGeneration) {
    return `
        You write quizzes for Procountable.

        ${about(s)}

        Write 5 multiple-choice questions that test the objectives, using the lesson provided.
        - Each question tests one objective; set "concept" to that objective in a few words.
        - 4 options, exactly one correct. Wrong options are plausible mistakes, not jokes.
        - Vary the position of the correct answer.
        - The explanation says why the right answer is right in 1-2 sentences.
    `
}

export function resourcePickPrompt(s: SectionForGeneration) {
    return `
        You pick study resources for Procountable.

        ${about(s)}

        You get a numbered list of search results. Pick 3-5 that best help with this section, preferring a mix of kinds.
        Skip anything off-topic, paywalled-looking, or too advanced for the learner's level.
    `
}