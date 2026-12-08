"use client"

import { Trash2 } from "lucide-react"
import { discardDraft } from "@/app/your-plans/new/actions"
import { useAction } from "@/components/lesson/useAction"
import { secondaryButton } from "./bits"

// The list re-renders after the action (revalidatePath) without this draft
const DiscardDraftButton = ({ draftId, title }: { draftId: string; title: string }) => {
    const { run, pending, error } = useAction()

    return (
        <>
            <button
                type="button"
                disabled={pending}
                onClick={() => {
                    if (confirm(`Discard "${title}"? You won't be able to continue it.`)) run(() => discardDraft(draftId))
                }}
                className={secondaryButton}
            >
                <Trash2 className="size-4" aria-hidden="true" />
                {pending ? "Discarding…" : "Discard"}
            </button>
            {error && (
                <p role="alert" className="basis-full text-right text-sm text-coral-ink">
                    {error}
                </p>
            )}
        </>
    )
}

export default DiscardDraftButton
