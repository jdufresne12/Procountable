import { serve } from "inngest/next"
import { inngest } from "@/lib/inngest/client"
import { hello } from "@/lib/inngest/functions/hello"
import { generateSection } from "@/lib/inngest/functions/generate-section"

export const { GET, POST, PUT } = serve({
    client: inngest,
    functions: [hello, generateSection],
})