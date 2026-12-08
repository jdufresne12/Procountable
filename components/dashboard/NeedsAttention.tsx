import Link from "next/link"
import { AlertTriangle, ArrowRight, FilePen, Pause, RotateCcw, XCircle } from "lucide-react"
import { formatDayLabel, formatShortDate } from "@/lib/dates"
import type { AttentionItem } from "@/lib/server/dashboard"
import PauseResumeButton from "@/components/plans/PauseResumeButton"

const linkClass = "inline-flex items-center gap-1.5 text-sm font-semibold text-brand-ink hover:underline"

// Hidden when there's nothing to act on
const NeedsAttention = ({ items }: { items: AttentionItem[] }) => {
    if (items.length === 0) return null

    return (
        <section aria-labelledby="attention-heading" className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 id="attention-heading" className="text-[13px] font-bold tracking-[0.08em] text-slate-500 uppercase">
                Needs attention
            </h2>
            <ul className="flex flex-col divide-y divide-slate-100">
                {items.map((item) => (
                    <li key={itemKey(item)} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                        {item.kind === "missed" && (
                            <>
                                <AlertTriangle className="size-5 shrink-0 text-coral-ink" aria-hidden="true" />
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
                                <XCircle className="size-5 shrink-0 text-coral-ink" aria-hidden="true" />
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
                                <RotateCcw className="size-5 shrink-0 text-sun-ink" aria-hidden="true" />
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
                                <Pause className="size-5 shrink-0 text-slate-500" aria-hidden="true" />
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
                                <FilePen className="size-5 shrink-0 text-slate-500" aria-hidden="true" />
                                <p className="min-w-0 flex-1 basis-60 text-[15px]">
                                    <span className="text-slate-500">Draft:</span> <strong>{item.title}</strong>
                                    <span className="text-slate-500"> · {item.stage}</span>
                                </p>
                                <Link href={item.href} className={linkClass}>
                                    {item.outlined ? "Review" : "Continue"}
                                    <ArrowRight className="size-4" aria-hidden="true" />
                                </Link>
                            </>
                        )}
                        {item.kind === "moreDrafts" && (
                            <Link href="/your-plans?tab=drafts" className={`${linkClass} pl-8`}>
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
