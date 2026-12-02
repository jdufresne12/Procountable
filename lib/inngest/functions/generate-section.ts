import { z } from "zod"
import { generateText, Output } from "ai"
import { inngest } from "@/lib/inngest/client"
import { models } from "@/lib/ai/models"
import { lessonSchema, quizDraftSchema, resourcePickSchema, toQuizQuestions, toResources } from "@/lib/ai/section-content"
import { lessonPrompt, quizPrompt, resourcePickPrompt } from "@/lib/ai/prompts/section"
import { getSectionForGeneration, saveSectionContent, setContentStatus } from "@/lib/server/sections"
import { linkWorks, searchWeb } from "@/lib/server/resources"

const eventData = z.object({ sectionId: z.uuid(), userId: z.string() })

export const generateSection = inngest.createFunction(
    {
        id: "generate-section",
        triggers: { event: "section/generate" },
        retries: 3,
        concurrency: { key: "event.data.userId", limit: 2 }, // one user can't start 50 jobs at once
        onFailure: async ({ event, error }) => {
            // Runs after the last retry fails. The original event is nested inside.
            const { sectionId } = eventData.parse(event.data.event.data)
            await setContentStatus(sectionId, "failed", error.message)
        },
    },
    async ({ event, step }) => {
        const { sectionId, userId } = eventData.parse(event.data)

        const section = await step.run("load", () => getSectionForGeneration(userId, sectionId))
        if (!section) return { skipped: "section not found" }
        if (section.contentStatus === "ready") return { skipped: "already generated" }

        await step.run("mark-generating", () => setContentStatus(sectionId, "generating"))

        const candidates = await step.run("search", async () => {
            const queries = [`${section.title} ${section.planName} tutorial`, `${section.title} practice exercises`]
            const results = (await Promise.all(queries.map((q) => searchWeb(q)))).flat()
            return [...new Map(results.map((r) => [r.url, r])).values()] // drop duplicate URLs
        })

        const working = await step.run("check-links", async () => {
            const ok = await Promise.all(candidates.map((c) => linkWorks(c.url)))
            return candidates.filter((_, i) => ok[i])
        })

        const resources = await step.run("pick-resources", async () => {
            if (working.length === 0) return []
            const { output } = await generateText({
                model: models.fast,
                system: resourcePickPrompt(section),
                prompt: JSON.stringify(working.map((r, index) => ({ index, title: r.title, snippet: r.content }))),
                output: Output.object({ schema: resourcePickSchema }),
            })
            return toResources(output, working)
        })

        const lesson = await step.run("lesson", async () => {
            const { output } = await generateText({
                model: models.writer,
                system: lessonPrompt(section),
                prompt: "Write the lesson.",
                output: Output.object({ schema: lessonSchema }),
            })
            return output.blocks
        })

        const quiz = await step.run("quiz", async () => {
            const { output } = await generateText({
                model: models.fast,
                system: quizPrompt(section),
                prompt: `The lesson:\n${JSON.stringify(lesson)}`,
                output: Output.object({ schema: quizDraftSchema }),
            })
            return toQuizQuestions(output)
        })

        await step.run("save", () => saveSectionContent(sectionId, { lesson, resources, quiz }))

        return { sectionId, resources: resources.length, blocks: lesson.length, questions: quiz.length }
    },
)