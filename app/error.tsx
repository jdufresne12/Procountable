"use client"

import { useEffect } from "react"
import Link from "next/link"
import { RotateCcw, TriangleAlert } from "lucide-react"
import { cn } from "cn"
import { card, pageTitle, primaryButton, secondaryButton } from "@/components/plans/bits"

// Shown when a page throws while rendering. "Try again" calls Next 16's retry(): re-fetch and re-render.
// The error's message isn't shown: in production server errors are a generic digest anyway.
// `error` can be anything that was thrown, so narrow it before reading digest.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
    const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null

    useEffect(() => {
        console.error(error)
    }, [error])

    return (
        <main className="page-narrow flex flex-1 flex-col justify-center py-12">
            <section role="alert" className={cn(card, "flex flex-col items-start gap-5 p-6 shadow-hard-lg sm:p-10")}>
                <span className="flex size-16 animate-shake items-center justify-center rounded-2xl border-2 border-edge bg-coral text-on-bright">
                    <TriangleAlert className="size-8" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-2">
                    <h1 className={pageTitle}>Something went sideways</h1>
                    <p className="max-w-md text-[15px] text-muted-foreground">
                        That&apos;s on us, not you. Your plans and progress are saved. Give it another try.
                    </p>
                    {digest && <p className="font-mono text-xs text-subtle-foreground">Ref: {digest}</p>}
                </div>
                <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={() => retry()} className={primaryButton}>
                        <RotateCcw className="size-4" aria-hidden="true" />
                        Try again
                    </button>
                    <Link href="/" className={secondaryButton}>
                        Back to dashboard
                    </Link>
                </div>
            </section>
        </main>
    )
}
