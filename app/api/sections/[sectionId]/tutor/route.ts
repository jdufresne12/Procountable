import { z } from "zod"
import { streamText, convertToModelMessages, createUIMessageStreamResponse, toUIMessageStream, type UIMessage } from "ai"
import { requireUserId } from "@/lib/server/auth"
import { getSectionForTutor } from "@/lib/server/sections"
import { tutorSystemPrompt } from "@/lib/ai/prompts/tutor"
import { models } from "@/lib/ai/models"

// History isn't saved: the browser sends the whole conversation each time. So the server treats it as
// untrusted input: only user/assistant text, a capped number of messages, and a capped length.
const MAX_MESSAGES = 30
const MAX_MESSAGE_CHARS = 4000

const messageSchema = z.object({
    id: z.string().max(100),
    role: z.enum(["user", "assistant"]), // no "system": the client can't rewrite the tutor's instructions
    parts: z.array(z.looseObject({ type: z.string() })),
})
const bodySchema = z.object({
    messages: z.array(messageSchema).min(1).max(MAX_MESSAGES),
})

export async function POST(req: Request, ctx: RouteContext<"/api/sections/[sectionId]/tutor">) {
    const userId = await requireUserId()

    const { sectionId } = await ctx.params
    const id = z.uuid().safeParse(sectionId)
    if (!id.success) return new Response("Bad request", { status: 400 })

    const body = bodySchema.safeParse(await req.json())
    if (!body.success) return new Response("Bad request", { status: 400 })

    // Keep only the text of each message (drops step markers and anything else the client sent)
    const messages: UIMessage[] = []
    for (const m of body.data.messages) {
        const text = m.parts
            .filter((p) => p.type === "text" && typeof p.text === "string")
            .map((p) => p.text as string)
            .join("")
        if (text.length > MAX_MESSAGE_CHARS) return new Response("Message too long", { status: 413 })
        if (text) messages.push({ id: m.id, role: m.role, parts: [{ type: "text", text }] })
    }
    if (messages.at(-1)?.role !== "user") return new Response("Bad request", { status: 400 })

    // Ownership + not locked + lesson ready, all in one query
    const section = await getSectionForTutor(userId, id.data)
    if (!section) return new Response("Not found", { status: 404 })

    const result = streamText({
        model: models.writer,
        system: tutorSystemPrompt(section),
        messages: await convertToModelMessages(messages),
    })

    return createUIMessageStreamResponse({
        stream: toUIMessageStream({ stream: result.stream, originalMessages: messages }),
    })
}
