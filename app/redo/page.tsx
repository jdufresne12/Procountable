import { getRedoQueue } from "@/lib/server/redo"
import Link from "next/link"
import { RotateCcw } from "lucide-react"
import { cn } from "cn"
import RedoReview from "@/components/redo/RedoReview"
import { card, pageTitle, secondaryButton } from "@/components/plans/bits"

export const metadata = { title: "Redo queue" }

export default async function RedoPage() {
    const { due, later } = await getRedoQueue()

    return (
        <main className="page-narrow flex flex-col gap-6 py-6 sm:py-8 lg:py-10">
            <header className="flex flex-col gap-3">
                <h1 className={pageTitle}>
                    Redo <span className="highlight">queue</span>
                </h1>
                <div className="flex flex-wrap gap-2">
                    <span className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-edge px-3 text-sm font-bold", due.length > 0 ? "bg-sun text-on-bright" : "bg-card")}>
                        {due.length} due today
                    </span>
                    {later > 0 && (
                        <span className="inline-flex h-9 items-center rounded-full border-2 border-edge bg-card px-3 text-sm font-bold">{later} coming up later</span>
                    )}
                </div>
                <p className="text-[15px] text-muted-foreground">
                    Missed quiz questions and mastery gaps come back on a spaced schedule until they stick.
                </p>
            </header>

            {due.length === 0 ? (
                <section className={cn(card, "flex flex-col items-center gap-3 border-dashed border-border-strong px-6 py-12 text-center")}>
                    <span className="flex size-14 items-center justify-center rounded-2xl border-2 border-edge bg-mint text-on-bright">
                        <RotateCcw className="size-6" aria-hidden="true" />
                    </span>
                    <h2 className="font-heading text-xl font-bold">Nothing due right now</h2>
                    <p className="max-w-sm text-[15px] text-muted-foreground">
                        {later > 0 ? "You're all caught up. Check back tomorrow." : "Missed quiz questions and mastery-check gaps show up here."}
                    </p>
                    <Link href="/" className={cn(secondaryButton, "mt-2")}>
                        Back to dashboard
                    </Link>
                </section>
            ) : (
                <RedoReview items={due} />
            )}
        </main>
    )
}
