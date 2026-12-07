import "server-only"
import { inngest } from "./client"

// Queue multiple section content generations
export async function queueSectionGeneration(userId: string, sectionIds: string[]) {
    if (sectionIds.length === 0) return
    try {
        await inngest.send(sectionIds.map((sectionId) => ({
            name: "section/generate",
            data: { sectionId, userId }
        })))
    } catch (error) {
        console.error("Couldn't queue section generation", sectionIds, error)
    }
}