"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { requireUserId } from "@/lib/server/auth"
import { PASS_SCORE } from "@/lib/plans/progress"
import {
    advanceStep, completeSection, getQuizScore, getSectionForProgress, recordAnswer,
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

    if (section.currentStep === "learn") await advanceStep(section.id, "learn", "practice")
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

        if (section.plan.rules.masteryCheck) await advanceStep(section.id, "practice", "check")
        else await completeSection(section)
    }

    refresh(section.planId)
    return { ok: true }
}

// Placeholder until the mastery interview (v2) replaces it
export async function finishCheck(sectionId: unknown): Promise<Result> {
    const loaded = await loadCurrent(sectionId)
    if ("error" in loaded) return { ok: false, error: loaded.error! }
    const { section } = loaded

    if (section.currentStep === "check") await completeSection(section)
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