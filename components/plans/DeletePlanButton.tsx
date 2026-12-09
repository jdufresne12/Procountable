"use client"

import { useRouter } from "next/navigation"
import { Trash2 } from "lucide-react"
import { deletePlan } from "@/app/your-plans/actions"
import { useAction } from "@/components/lesson/useAction"
import { buttonVariants } from "@/components/ui/button"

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
                className={buttonVariants({ variant: "destructive" })}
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
