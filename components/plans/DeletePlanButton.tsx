"use client"

import { useRouter } from "next/navigation"
import { Trash2 } from "lucide-react"
import { deletePlan } from "@/app/your-plans/actions"
import { useAction } from "@/components/lesson/useAction"
import { focusRing } from "./bits"

// Same shape as DiscardDraftButton. replace (not push), so Back doesn't land on the deleted plan's 404.
const DeletePlanButton = ({ planId, name }: { planId: string; name: string }) => {
    const router = useRouter()
    const { run, pending, error } = useAction()

    return (
        <div className="flex flex-col items-start gap-2">
            <button
                type="button"
                disabled={pending}
                onClick={() => {
                    if (confirm(`Delete "${name}"? Its sections, progress and quiz history will be gone for good. This can't be undone.`))
                        run(() => deletePlan(planId), () => router.replace("/your-plans"))
                }}
                className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-coral bg-white px-4 text-sm font-semibold text-coral-ink transition-colors hover:bg-coral-soft disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
            >
                <Trash2 className="size-4" aria-hidden="true" />
                {pending ? "Deleting…" : "Delete plan"}
            </button>
            {error && (
                <p role="alert" className="text-sm text-coral-ink">
                    {error}
                </p>
            )}
        </div>
    )
}

export default DeletePlanButton
