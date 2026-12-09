import Link from "next/link"
import { Compass } from "lucide-react"
import { cn } from "cn"
import { card, pageTitle, primaryButton, secondaryButton } from "@/components/plans/bits"

// Any URL that doesn't exist, and every notFound() (e.g. someone else's plan id)
export default function NotFound() {
    return (
        <main className="page-narrow flex flex-1 flex-col justify-center py-12">
            <section className={cn(card, "flex flex-col items-start gap-5 p-6 shadow-hard-lg sm:p-10")}>
                <span className="flex size-16 animate-pop-in items-center justify-center rounded-2xl border-2 border-edge bg-sun text-on-bright">
                    <Compass className="size-8" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-2">
                    <p className="font-mono text-sm font-semibold text-muted-foreground">404</p>
                    <h1 className={pageTitle}>This page wandered off</h1>
                    <p className="max-w-md text-[15px] text-muted-foreground">
                        The link might be old, or the plan was deleted. Your progress is safe.
                    </p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <Link href="/" className={primaryButton}>
                        Back to dashboard
                    </Link>
                    <Link href="/your-plans" className={secondaryButton}>
                        Your plans
                    </Link>
                </div>
            </section>
        </main>
    )
}
