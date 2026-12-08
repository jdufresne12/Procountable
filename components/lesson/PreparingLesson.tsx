"use client"

import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Sparkles } from "lucide-react"
import { retrySectionContent } from "@/app/your-plans/actions"
import { card, secondaryButton } from "@/components/plans/bits"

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

    return (
        <div className={`${card} flex flex-col items-start gap-4 p-5 sm:p-6`} role="status">
            <span className="flex size-10 items-center justify-center rounded-xl bg-brand text-white">
                <Sparkles className="size-5" aria-hidden="true" />
            </span>
            {status === "failed" ? (
                <>
                    <p className="font-semibold">We couldn&apos;t build this lesson.</p>
                    {error && <p className="text-sm text-slate-500">{error}</p>}
                </>
            ) : (
                <p className="font-semibold">Preparing your lesson… this usually takes under a minute.</p>
            )}
            {(status === "failed" || stuck) && (
                <button type="button" onClick={retry} disabled={retrying} className={secondaryButton}>
                    {retrying ? "Starting…" : status === "failed" ? "Try again" : "Generate lesson"}
                </button>
            )}
        </div>
    )
}