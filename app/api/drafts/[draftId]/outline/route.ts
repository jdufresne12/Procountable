import { z } from "zod"
import { streamText, Output, createTextStreamResponse, toTextStream } from "ai"
import { requireUserId } from "@/lib/server/auth"
import { getDraft } from "@/lib/server/drafts"
import { intakeSchema } from "@/lib/ai/intake"
import { outlineSchema } from "@/lib/ai/outline"
import { outlineSystemPrompt, outlineUserPrompt } from "@/lib/ai/prompts/outline"
import { models } from "@/lib/ai/models"

const bodySchema = z.object({
    note: z.string().max(500).optional(),
    feedback: z.array(z.string()).max(10).optional(),
})

export async function POST(req: Request, ctx: RouteContext<"/api/drafts/[draftId]/outline">) {
    await requireUserId()

    const { draftId } = await ctx.params
    const id = z.uuid().safeParse(draftId)
    if (!id.success) return new Response("Bad request", { status: 400 })

    const body = bodySchema.safeParse(await req.json())
    if (!body.success) return new Response("Bad request", { status: 400 })

    const draft = await getDraft(id.data)
    if (!draft) return new Response("Not found", { status: 404 })

    // The full schema, not the partial one: every intake field must be there
    const intake = intakeSchema.safeParse(draft.intake)
    if (!intake.success) return new Response("Intake isn't complete", { status: 409 })

    const result = streamText({
        model: models.planner,
        system: outlineSystemPrompt(intake.data),
        prompt: outlineUserPrompt({ ...body.data, previous: draft.draft }),
        output: Output.object({ schema: outlineSchema }),
    })

    return createTextStreamResponse({ stream: toTextStream({ stream: result.stream }) })
}