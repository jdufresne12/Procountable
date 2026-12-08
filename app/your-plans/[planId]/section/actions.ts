"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { requireUserId } from "@/lib/server/auth"
import { PASS_SCORE } from "@/lib/plans/progress"
import { generateText, Output } from "ai"
import { models } from "@/lib/ai/models"
import { rubricSchema, toRubric } from "@/lib/ai/mastery"
import { graderSystemPrompt } from "@/lib/ai/prompts/mastery"
import { countAnswers, interviewLength, masteryOutcome } from "@/lib/plans/mastery"
import { getSectionForCheck, recordMasteryResult, toTranscript } from "@/lib/server/mastery"
import { recordStudyDay } from "@/lib/server/streak"
import {
    advanceStep, completeSection, getQuizScore, getSectionForProgress, recordAnswer, startQuizRound,
} from "@/lib/server/progress"

type Result = { ok: true } | { ok: false; error: string }

// Not exported, so it isn't an action: just a shared first step for the ones below
async function loadCurrent(sectionId: unknown) {
    await requireUserId()
    const id = z.uuid().safeParse(sectionId)
    if (!id.success) return { error: "Section not found." } as const
    const section = await getSectionForProgress(id.data)

    if (!section) return { error: "Section not found." } as const
    if (section.plan.lifecycle !== "active") return { error: "Resume this plan to keep going." } as const
    if (section.status !== "current") return { error: "This isn't your current section." } as const
    return { section } as const
}

function refresh(planId: string) {
    revalidatePath(`/your-plans/${planId}`, "layout") // the plan page and every section page under it
    revalidatePath("/")
}

export async function finishLearn(sectionId: unknown): Promise<Result> {
    const loaded = await loadCurrent(sectionId)
    if ("error" in loaded) return { ok: false, error: loaded.error! }
    const { section } = loaded

    if (section.currentStep === "learn") {
        const moved = await advanceStep(section.id, "learn", "practice")
        if (moved) await recordStudyDay(await requireUserId(), section.plan.timezone)
    }
    refresh(section.planId)
    return { ok: true }
}

const answerSchema = z.object({ questionId: z.string().max(20), choiceId: z.string().max(20) })

export async function submitAnswer(sectionId: unknown, input: unknown): Promise<Result & { correct?: boolean }> {
    await requireUserId()
    const id = z.uuid().safeParse(sectionId)
    const answer = answerSchema.safeParse(input)
    if (!id.success || !answer.success) return { ok: false, error: "Invalid answer." }

    // Answers on done sections are allowed too, for review; locked ones are not
    const section = await getSectionForProgress(id.data)
    if (!section || section.status === "locked") return { ok: false, error: "Section not available." }

    const result = await recordAnswer(section, answer.data.questionId, answer.data.choiceId)
    if (!result) return { ok: false, error: "Unknown question or option." }
    return { ok: true, correct: result.correct }
}

// "Retry practice": a new round of different questions from the section's pool
export async function retryQuiz(sectionId: unknown): Promise<Result> {
    await requireUserId()
    const id = z.uuid().safeParse(sectionId)
    if (!id.success) return { ok: false, error: "Section not found." }

    // Like submitAnswer: allowed on current and done sections (review), not locked ones
    const section = await getSectionForProgress(id.data)
    if (!section || section.status === "locked") return { ok: false, error: "Section not available." }

    await startQuizRound(section)
    refresh(section.planId)
    return { ok: true }
}

export async function finishPractice(sectionId: unknown): Promise<Result> {
    const loaded = await loadCurrent(sectionId)
    if ("error" in loaded) return { ok: false, error: loaded.error! }
    const { section } = loaded

    if (section.currentStep === "practice") {
        const { answered, total, score } = await getQuizScore(section)
        if (answered < total) return { ok: false, error: `Answer all ${total} questions first.` }
        if (score < PASS_SCORE)
            return {
                ok: false,
                error: `You scored ${Math.round(score * 100)}%. Review the explanations and retake the quiz. You need ${PASS_SCORE * 100}% to move on.`,
            }

        const moved = section.plan.rules.masteryCheck
            ? await advanceStep(section.id, "practice", "check")
            : await completeSection(section)
        if (moved) await recordStudyDay(await requireUserId(), section.plan.timezone)
    }

    refresh(section.planId)
    return { ok: true }
}

// Placeholder until the mastery interview (v2) replaces it
// Grades the mastery interview. Pass / pass with gaps completes the section; retry stays on the check step.
export async function finishCheck(sectionId: unknown): Promise<Result> {
    const loaded = await loadCurrent(sectionId)
    if ("error" in loaded) return { ok: false, error: loaded.error! }
    const { section } = loaded
    if (section.currentStep !== "check") {
        refresh(section.planId) // an earlier click already finished it
        return { ok: true }
    }

    const userId = await requireUserId()
    const check = await getSectionForCheck(userId, section.id)
    if (!check) return { ok: false, error: "This section doesn't have a mastery check right now." }

    // Code decides when the interview is over, not the model
    const total = interviewLength(check.objectives.length)
    if (countAnswers(check.messages) < total) return { ok: false, error: `Answer all ${total} questions first.` }

    let rubric: RubricItem[] | null = null
    try {
        const { output } = await generateText({
            model: models.writer,
            system: graderSystemPrompt(check),
            prompt: `The interview transcript:\n${JSON.stringify(toTranscript(check.messages))}`,
            output: Output.object({ schema: rubricSchema }),
        })
        rubric = toRubric(output, check.objectives)
    } catch (err) {
        console.error("Mastery grading failed", err)
    }
    if (!rubric) return { ok: false, error: "Grading didn't work this time. Your answers are saved, so try again." }

    const outcome = masteryOutcome(rubric.map((r) => r.level))
    const recorded = await recordMasteryResult(userId, check, { outcome, rubric })
    if (recorded && outcome !== "retry") {
        const completed = await completeSection(section)
        if (completed) await recordStudyDay(userId, section.plan.timezone)
    }

    refresh(section.planId)
    return { ok: true }
}

export async function skipSection(sectionId: unknown, reason: unknown): Promise<Result> {
    const loaded = await loadCurrent(sectionId)
    if ("error" in loaded) return { ok: false, error: loaded.error! }
    const { section } = loaded

    if (!section.plan.rules.allowSkipping) return { ok: false, error: "This plan doesn't allow skipping." }
    const why = z.string().max(300).safeParse(reason ?? "")
    if (!why.success) return { ok: false, error: "Keep the reason under 300 characters." }

    await completeSection(section, { skipReason: why.data.trim() })
    refresh(section.planId)
    return { ok: true }
}