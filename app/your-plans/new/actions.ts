"use server"

import { z } from "zod"
import { redirect } from "next/navigation"
import { requireUserId } from "@/lib/server/auth"
import { createDraft, getDraft, saveDraftOutline } from "@/lib/server/drafts"
import { intakeSchema } from "@/lib/ai/intake"
import { checkOutline, outlineSchema, outlineSectionSchema, type Outline } from "@/lib/ai/outline"

type SaveResult = { ok: true; outline: Outline } | { ok: false; problems: string[] }

export async function startDraft() {
    const id = await createDraft()
    redirect(`/your-plans/new?draft=${id}`)
}

export async function saveOutline(draftId: string, input: unknown): Promise<SaveResult> {
    const userId = await requireUserId()
    const id = z.uuid().parse(draftId)

    const outline = outlineSchema.safeParse(input)
    if (!outline.success) return { ok: false, problems: ["The outline didn't match the expected shape."] }

    const draft = await getDraft(id)
    if (!draft) return { ok: false, problems: ["Draft not found."] }

    const intake = intakeSchema.safeParse(draft.intake)
    if (!intake.success) return { ok: false, problems: ["Intake isn't complete yet."] }

    const problems = checkOutline(outline.data, intake.data)
    if (problems.length) return { ok: false, problems }

    await saveDraftOutline(userId, id, outline.data)
    return { ok: true, outline: outline.data }
}

const sectionEditSchema = outlineSectionSchema.pick({ title: true, summary: true })

export async function updateOutlineSection(draftId: string, index: number, input: unknown): Promise<SaveResult> {
    const userId = await requireUserId()
    const id = z.uuid().parse(draftId)
    const edit = sectionEditSchema.safeParse(input)
    if (!edit.success) return { ok: false, problems: ["Title or summary is too short or too long."] }

    const draft = await getDraft(id)
    if (!draft?.draft || !draft.draft.sections[index]) return { ok: false, problems: ["Section not found."] }

    const sections = draft.draft.sections.map((s, i) => (i === index ? { ...s, ...edit.data } : s))
    const outline = { ...draft.draft, sections }
    await saveDraftOutline(userId, id, outline)
    return { ok: true, outline }
}