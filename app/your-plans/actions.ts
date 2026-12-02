"use server"

import { z } from "zod"
import { requireUserId } from "@/lib/server/auth"
import { inngest } from "@/lib/inngest/client"
import { getSectionForGeneration, setContentStatus } from "@/lib/server/sections"

export async function retrySectionContent(sectionId: string) {
    const userId = await requireUserId()
    const id = z.uuid().parse(sectionId)

    const section = await getSectionForGeneration(userId, id)
    if (!section || section.contentStatus === "ready" || section.contentStatus === "generating")
        return

    await setContentStatus(id, "pending")
    await inngest.send({ name: "section/generate", data: { sectionId: id, userId } })
}