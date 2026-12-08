"use client"

import { useState } from "react"
import { Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"

// Replays the motion tokens so they can be judged in isolation. Temporary, with the styleguide.
export default function MotionDemo() {
    const [run, setRun] = useState(0)

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-6" key={run}>
                <div className="flex flex-col items-center gap-2">
                    <span className="flex size-14 animate-pop-in items-center justify-center rounded-full bg-mint text-foreground">
                        <Check className="size-7" strokeWidth={3} aria-hidden="true" />
                    </span>
                    <span className="text-xs text-muted-foreground">pop-in (correct)</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                    <span className="flex h-14 animate-shake items-center gap-2 rounded-2xl border-2 border-coral bg-coral-soft px-4 font-semibold text-coral-ink">
                        <X className="size-5" aria-hidden="true" /> Not quite
                    </span>
                    <span className="text-xs text-muted-foreground">shake (wrong)</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                    <span className="flex h-14 animate-rise-in items-center rounded-2xl bg-card px-4 font-semibold shadow-card">
                        Next step
                    </span>
                    <span className="text-xs text-muted-foreground">rise-in (step change)</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                    <span className="h-14 w-48 animate-shimmer rounded-2xl bg-[linear-gradient(90deg,var(--muted)_0%,var(--brand-soft)_50%,var(--muted)_100%)] bg-[length:200%_100%]" />
                    <span className="text-xs text-muted-foreground">shimmer (loading)</span>
                </div>
            </div>
            <Button variant="secondary" size="sm" className="self-start" onClick={() => setRun((r) => r + 1)}>
                Replay
            </Button>
        </div>
    )
}
