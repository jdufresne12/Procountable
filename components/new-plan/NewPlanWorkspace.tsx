"use client"

import { useEffect, useRef, useState } from "react"
import { useObject } from "@ai-sdk/react"
import { outlineSchema, type Outline } from "@/lib/ai/outline"
import type { Intake } from "@/lib/ai/intake"
import type { IntakeUIMessage } from "@/lib/ai/intake-tools"
import { saveOutline, updateOutlineSection } from "@/app/your-plans/new/actions"
import { useTransition } from "react"
import { commitDraft } from "@/app/your-plans/new/actions"
import type { PlanRules } from "@/lib/plans/rules"
import IntakeChat from "./IntakeChat"
import DraftPanel from "./DraftPanel"
import { NewPlanHeading } from "./NewPlanHeading"

export function NewPlanWorkspace({ draftId, initialMessages, initialIntake, initialOutline, initialPrompt }: {
    draftId: string
    initialPrompt?: string
    initialMessages: IntakeUIMessage[]
    initialIntake: Partial<Intake>
    initialOutline: Outline | null
}) {
    const [committing, startCommit] = useTransition()
    const [outline, setOutline] = useState<Outline | null>(initialOutline)
    const [problems, setProblems] = useState<string[]>([])
    const retried = useRef(false)
    const panelRef = useRef<HTMLDivElement>(null)

    const { object, submit, isLoading, stop } = useObject({
        api: `/api/drafts/${draftId}/outline`,
        schema: outlineSchema,
        async onFinish({ object }) {
            if (!object) {
                setProblems(["The draft came back malformed. Try regenerating."])
                return
            }
            const result = await saveOutline(draftId, object)
            if (result.ok) {
                setOutline(result.outline)
                setProblems([])
            } else if (!retried.current) {
                // One automatic retry, telling the model exactly what failed
                retried.current = true
                submit({ feedback: result.problems })
            } else {
                setProblems(result.problems)
            }
        },
    })

    function generate(note?: string) {
        retried.current = false
        setProblems([])
        submit({ note })
    }

    async function saveSection(index: number, edit: { title: string; summary: string }) {
        const result = await updateOutlineSection(draftId, index, edit)
        if (!result.ok) return result.problems[0]
        setOutline(result.outline)
        return null
    }

    function commit(rules: PlanRules) {
        startCommit(async () => {
            const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
            const result = await commitDraft(draftId, { rules, timezone })
            // On success the action redirects, so we only get here on failure
            if (result && !result.ok) setProblems([result.error])
        })
    }

    // On phones the panel lands below the chat, so bring it into view when drafting starts
    useEffect(() => {
        if (isLoading) panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }, [isLoading])

    const showPanel = isLoading || outline !== null || object !== undefined
    const shown = isLoading ? object : (outline ?? object)

    return (
        <div className={showPanel ? "grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]" : "mx-auto w-full max-w-3xl"}>
            <div className="flex min-w-0 flex-col gap-6">
                <NewPlanHeading />
                <IntakeChat
                    id={draftId}
                    initialMessages={initialMessages}
                    initialIntake={initialIntake}
                    initialPrompt={initialPrompt}
                    onDraftRequest={() => generate()}
                    drafting={isLoading}
                    hasDraft={outline !== null}
                />
            </div>
            {showPanel && (
                <div ref={panelRef} className="min-w-0 scroll-mt-20 md:scroll-mt-6">
                    <DraftPanel
                        outline={shown}
                        streaming={isLoading}
                        problems={problems}
                        onRegenerate={generate}
                        onStop={stop}
                        onSaveSection={saveSection}
                        onCommit={commit}
                        committing={committing}
                    />
                </div>
            )}
        </div>
    )
}