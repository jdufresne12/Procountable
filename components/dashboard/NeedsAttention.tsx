import Link from "next/link"
import { AlertTriangle, ArrowRight, FilePen, Pause, RotateCcw, XCircle } from "lucide-react"
import { formatDayLabel, formatShortDate } from "@/lib/dates"
import type { AttentionItem } from "@/lib/server/dashboard"
import { cn } from "cn"
import { buttonVariants } from "@/components/ui/button"
import { cardBase } from "@/components/ui/card"
import { eyebrow } from "@/components/plans/bits"
import PauseResumeButton from "@/components/plans/PauseResumeButton"

const linkClass = buttonVariants({ variant: "secondary", size: "sm" })
const icon = "flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-edge [&_svg]:size-4.5"

// Hidden when there's nothing to act on
const NeedsAttention = ({ items }: { items: AttentionItem[] }) => {
    if (items.length === 0) return null

    return (
        <section aria-labelledby="attention-heading" className={cn(cardBase, "flex flex-col gap-3 border-coral bg-coral-soft/40 p-4 sm:p-5")}>
            <h2 id="attention-heading" className={eyebrow}>
                Needs attention
            </h2>
            <ul className="flex flex-col divide-y-2 divide-border">
                {items.map((item) => (
                    <li key={itemKey(item)} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                        {item.kind === "missed" && (
                            <>
                                <span className={cn(icon, "bg-coral text-on-bright")}><AlertTriangle aria-hidden="true" /></span>
                                <p className="min-w-0 flex-1 basis-60 text-[15px]">
                                    <strong>{item.planName}:</strong> {item.count} missed session{item.count === 1 ? "" : "s"} since{" "}
                                    {formatDayLabel(item.since)}
                                </p>
                                <Link href={item.href} className={linkClass}>
                                    Catch up
                                    <ArrowRight className="size-4" aria-hidden="true" />
                                </Link>
                            </>
                        )}
                        {item.kind === "failed" && (
                            <>
                                <span className={cn(icon, "bg-coral text-on-bright")}><XCircle aria-hidden="true" /></span>
                                <p className="min-w-0 flex-1 basis-60 text-[15px]">
                                    <strong>{item.planName}:</strong> the lesson for section {item.sectionNumber} ({item.sectionTitle}) failed to generate
                                </p>
                                <Link href={item.href} className={linkClass}>
                                    Retry
                                    <ArrowRight className="size-4" aria-hidden="true" />
                                </Link>
                            </>
                        )}
                        {item.kind === "redo" && (
                            <>
                                <span className={cn(icon, "bg-sun text-on-bright")}><RotateCcw aria-hidden="true" /></span>
                                <p className="min-w-0 flex-1 basis-60 text-[15px]">
                                    <strong>Redo queue:</strong> {item.count} item{item.count === 1 ? "" : "s"} due for review
                                </p>
                                <Link href={item.href} className={linkClass}>
                                    Review
                                    <ArrowRight className="size-4" aria-hidden="true" />
                                </Link>
                            </>
                        )}
                        {item.kind === "paused" && (
                            <>
                                <span className={cn(icon, "bg-card text-muted-foreground")}><Pause aria-hidden="true" /></span>
                                <p className="min-w-0 flex-1 basis-60 text-[15px]">
                                    <strong>{item.planName}</strong> is paused{item.pausedOn ? ` (since ${formatShortDate(item.pausedOn)})` : ""}
                                </p>
                                <div className="flex flex-wrap items-center justify-end gap-2">
                                    <PauseResumeButton planId={item.planId} lifecycle="paused" />
                                </div>
                            </>
                        )}
                        {item.kind === "draft" && (
                            <>
                                <span className={cn(icon, "bg-brand-soft text-brand-ink")}><FilePen aria-hidden="true" /></span>
                                <p className="min-w-0 flex-1 basis-60 text-[15px]">
                                    <span className="text-muted-foreground">Draft:</span> <strong>{item.title}</strong>
                                    <span className="text-muted-foreground"> · {item.stage}</span>
                                </p>
                                <Link href={item.href} className={linkClass}>
                                    {item.outlined ? "Review" : "Continue"}
                                    <ArrowRight className="size-4" aria-hidden="true" />
                                </Link>
                            </>
                        )}
                        {item.kind === "moreDrafts" && (
                            <Link href="/your-plans?tab=drafts" className={cn(buttonVariants({ variant: "link" }), "ml-12 text-sm")}>
                                See all drafts ({item.count} more)
                                <ArrowRight className="size-4" aria-hidden="true" />
                            </Link>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    )
}

function itemKey(item: AttentionItem) {
    if (item.kind === "draft") return `draft-${item.draftId}`
    if (item.kind === "moreDrafts") return "more-drafts"
    if (item.kind === "redo") return "redo"
    return `${item.kind}-${item.planId}`
}

export default NeedsAttention
