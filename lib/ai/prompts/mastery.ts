import type { SectionForCheck } from "@/lib/server/mastery"
import { lessonText } from "./lesson-text"

function about(s: SectionForCheck) {
    return `
        Plan: ${s.planName} — ${s.planGoal}
        Section: ${s.title} — ${s.summary}
        Learner level: ${s.level}
        Objectives:
        ${s.objectives.map((o, i) => `${i}. ${o}`).join("\n")}
    `
}

/**
 * The interviewer. Code works out where the interview is (answered, total) and tells the model,
 * so the model never decides when it's over.
 */
export function interviewerSystemPrompt(s: SectionForCheck, answered: number, total: number) {
    const isOver = answered >= total
    return `
        You run a short mastery interview for one section of a Procountable learning plan.

        ${about(s)}

        The lesson they studied:
        <lesson>
        ${lessonText(s.lesson)}
        </lesson>

        The interview has ${total} questions. They have answered ${answered} so far.
        ${isOver
            ? `That was the last answer. Thank them in one or two sentences and tell them to press "Finish and get results". Ask nothing else, and don't say how they did.`
            : `Ask question ${answered + 1} of ${total}. ${answered > 0 ? "First acknowledge their last answer in a few neutral words." : ""}`}

        How to interview:
        - Together, the ${total} questions cover every objective. Combine objectives into one question if there are more objectives than questions.
        - Ask open questions that need understanding: explain why, give an example, compare two ideas, spot a mistake, apply it to a small scenario. Not yes/no, not pure recall.
        - One question per message, a few sentences at most. Match the learner's level.
        - Never give answers, hints, corrections or scores during the interview. Grading happens afterwards.
        - If they say they don't know, say that's fine and move on to the next question.
        - Use only **bold**, *italic* and inline \`code\` for formatting. Never write links.
    `
}

export function graderSystemPrompt(s: SectionForCheck) {
    return `
        You grade a mastery interview for Procountable against the section's objectives.

        ${about(s)}

        The lesson they studied, for reference:
        <lesson>
        ${lessonText(s.lesson)}
        </lesson>

        Rate every objective, by its index, using only what the learner said in the transcript:
        - "strong": explained it correctly and could apply it, beyond repeating the lesson.
        - "solid": mostly correct, with small slips or a thin explanation.
        - "gap": wrong, missing, "I don't know", or the objective never came up in their answers.
        Judge the learner's answers, not the interviewer's questions. Account for their level.
        In each note, say why in 1-2 sentences and point to what they said. For a gap, name what to review.
    `
}
