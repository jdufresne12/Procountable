"use client"

import { Pause, Play } from "lucide-react"
import { pausePlan, resumePlan } from "@/app/your-plans/actions"
import { useAction } from "@/components/lesson/useAction"
import { primaryButton, secondaryButton } from "./bits"

type Props = { planId: string; lifecycle: "active" | "paused" }

// The page re-renders after the action (revalidatePath), which swaps Pause for Resume
const PauseResumeButton = ({ planId, lifecycle }: Props) => {
    const { run, pending, error } = useAction()
    const paused = lifecycle === "paused"

    return (
        <>
            <button
                type="button"
                disabled={pending}
                onClick={() => run(() => (paused ? resumePlan(planId) : pausePlan(planId)))}
                className={paused ? primaryButton : secondaryButton}
            >
                {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
                {pending ? "Saving…" : paused ? "Resume plan" : "Pause plan"}
            </button>
            {error && (
                <p role="alert" className="basis-full text-right text-sm text-coral-ink">
                    {error}
                </p>
            )}
        </>
    )
}

export default PauseResumeButton
