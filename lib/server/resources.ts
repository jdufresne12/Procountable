import "server-only"
import { tavily } from "@tavily/core"
import type { Candidate } from "@/lib/ai/section-content"

const client = tavily({ apiKey: process.env.TAVILY_API_KEY! })

export async function searchWeb(query: string, maxResults = 5): Promise<Candidate[]> {
    const res = await client.search(query, { maxResults, searchDepth: "basic" })

    return res.results.map(({ title, url, content }) => ({
        title,
        url,
        content: content.slice(0, 300)
    }))
}

export async function linkWorks(url: string) {
    try {
        const res = await fetch(url, {
            redirect: "follow",
            signal: AbortSignal.timeout(5000),
            headers: { "User-Agent": "ProcountableLinkCheck/1.0" },
        })
        await res.body?.cancel() // Only need the status not the page
        return res.ok
    } catch {
        return false // timeout, DNS failure, refused connection
    }
}