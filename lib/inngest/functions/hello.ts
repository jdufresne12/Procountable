import { inngest } from "@/lib/inngest/client"

export const hello = inngest.createFunction(
    { id: "hello", triggers: { event: "test/hello" } },
    async ({ event, step }) => {
        const greeting = await step.run("make-greeting", async () => {
            return `Hello, ${event.data.name ?? "stranger"}!`
        })

        await step.sleep("wait-a-moment", "2s")

        const shout = await step.run("shout", async () => greeting.toUpperCase())
        return { greeting, shout }
    }
)