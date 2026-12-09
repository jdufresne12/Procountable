"use client"

import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { PenLine, RotateCcw, TriangleAlert } from "lucide-react"
import { cn } from "cn"
import { retrySectionContent } from "@/app/your-plans/actions"
import { card, primaryButton, secondaryButton, skeleton } from "@/components/plans/bits"

export function PreparingLesson({ sectionId, status, error }: {
    sectionId: string
    status: "pending" | "generating" | "failed"
    error: string | null
}) {
    const router = useRouter()
    const [waited, setWaited] = useState(0)
    const [retrying, startRetry] = useTransition()

    // Ask the server for fresh data every 3 seconds until the lesson is ready
    useEffect(() => {
        if (status === "failed") return
        const timer = setInterval(() => {
            router.refresh()
            setWaited((w) => w + 3)
        }, 3000)
        return () => clearInterval(timer)
    }, [status, router])

    function retry() {
        startRetry(async () => {
            await retrySectionContent(sectionId)
            setWaited(0)
            router.refresh()
        })
    }

    const stuck = status === "pending" && waited >= 30

    const failed = status === "failed"

    return (
        <div className={cn(card, "flex flex-col gap-6 overflow-hidden p-5 shadow-hard sm:p-8")} role="status">
            <div className="flex items-start gap-4">
                <span
                    className={cn(
                        "flex size-14 shrink-0 items-center justify-center rounded-2xl border-2 border-edge",
                        failed ? "bg-coral text-on-bright" : "bg-sun text-on-bright"
                    )}
                >
                    {failed ? (
                        <TriangleAlert className="size-6" aria-hidden="true" />
                    ) : (
                        <PenLine className="size-6 animate-wiggle" aria-hidden="true" />
                    )}
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                    {failed ? (
                        <>
                            <p className="font-heading text-xl font-bold sm:text-2xl">We couldn&apos;t build this lesson.</p>
                            <p className="text-[15px] text-muted-foreground">It happens now and then. Another go usually works.</p>
                            {error && <p className="font-mono text-xs text-subtle-foreground">{error}</p>}
                        </>
                    ) : (
                        <>
                            <p className="font-heading text-xl font-bold sm:text-2xl">Writing your lesson…</p>
                            <p className="text-[15px] text-muted-foreground">
                                {stuck ? "This is taking longer than usual." : "This usually takes under a minute. It'll open here on its own."}
                            </p>
                        </>
                    )}
                </div>
            </div>

            {!failed && (
                <>
                    {/* A lesson-shaped placeholder: something is happening, and roughly what will appear */}
                    <div className="flex flex-col gap-3" aria-hidden="true">
                        <span className={cn(shimmer, "h-6 w-2/5")} />
                        <span className={cn(shimmer, "h-3.5 w-full")} />
                        <span className={cn(shimmer, "h-3.5 w-11/12")} />
                        <span className={cn(shimmer, "h-3.5 w-3/4")} />
                        <span className={cn(shimmer, "mt-2 h-20 w-full rounded-2xl")} />
                    </div>
                    <ul className="flex flex-wrap gap-2 text-xs font-semibold text-muted-foreground">
                        {["Finds resources", "Checks the links", "Writes the lesson", "Makes practice questions"].map((t) => (
                            <li key={t} className="rounded-full border-2 border-dashed border-border-strong px-2.5 py-1">
                                {t}
                            </li>
                        ))}
                    </ul>
                </>
            )}

            {(failed || stuck) && (
                <button type="button" onClick={retry} disabled={retrying} className={cn(failed ? primaryButton : secondaryButton, "self-start")}>
                    <RotateCcw className="size-4" aria-hidden="true" />
                    {retrying ? "Starting…" : failed ? "Try again" : "Generate lesson"}
                </button>
            )}
        </div>
    )
}

const shimmer = skeleton
