import { z } from "zod"
import {
    streamText,
    convertToModelMessages,
    createUIMessageStreamResponse,
    toUIMessageStream,
    validateUIMessages,
    createIdGenerator,
    type UIMessage,
} from "ai"
import { requireUserId } from "@/lib/server/auth"
import { getSectionForCheck, saveCheckMessages } from "@/lib/server/mastery"
import { interviewerSystemPrompt } from "@/lib/ai/prompts/mastery"
import { countAnswers, interviewLength, START_MESSAGE } from "@/lib/plans/mastery"
import { models } from "@/lib/ai/models"

const MAX_ANSWER_CHARS = 4000

// Only the new message is sent; the interview so far is loaded from the database
const bodySchema = z.object({
    message: z.object({
        id: z.string().max(100),
        role: z.literal("user"),
        parts: z.array(z.looseObject({ type: z.string() })),
    }),
})

export async function POST(req: Request, ctx: RouteContext<"/api/sections/[sectionId]/check">) {
    const userId = await requireUserId()

    const { sectionId } = await ctx.params
    const id = z.uuid().safeParse(sectionId)
    if (!id.success) return new Response("Bad request", { status: 400 })

    const body = bodySchema.safeParse(await req.json())
    if (!body.success) return new Response("Bad request", { status: 400 })

    // Ownership + current section + on its check step + plan active, in one query
    const section = await getSectionForCheck(userId, id.data)
    if (!section) return new Response("Not found", { status: 404 })

    const total = interviewLength(section.objectives.length)
    const saved = section.messages
    if (countAnswers(saved) >= total) return new Response("The interview is over", { status: 409 })

    // The first message only starts the interview, so its text is fixed. After that, keep the answer's text only.
    const text = saved.length === 0
        ? START_MESSAGE
        : body.data.message.parts
            .filter((p) => p.type === "text" && typeof p.text === "string")
            .map((p) => p.text as string)
            .join("")
            .trim()
    if (!text) return new Response("Bad request", { status: 400 })
    if (text.length > MAX_ANSWER_CHARS) return new Response("Answer too long", { status: 413 })

    const message: UIMessage = { id: body.data.message.id, role: "user", parts: [{ type: "text", text }] }
    const messages = await validateUIMessages({ messages: [...saved, message] })

    const result = streamText({
        model: models.writer,
        system: interviewerSystemPrompt(section, countAnswers(messages), total),
        messages: await convertToModelMessages(messages),
    })

    // Keep generating if the tab closes, so the question still gets saved
    result.consumeStream()

    return createUIMessageStreamResponse({
        stream: toUIMessageStream({
            stream: result.stream,
            originalMessages: messages,
            generateMessageId: createIdGenerator({ prefix: "msg", size: 16 }),
            // No auth call in here (it can run after the browser disconnects): userId is passed in
            onEnd: async ({ messages }) => {
                await saveCheckMessages(userId, section.id, messages)
            },
        }),
    })
}
