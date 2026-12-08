import Link from "next/link"
import { ArrowRight, FilePen } from "lucide-react"
import type { DraftListItem } from "@/lib/server/drafts"
import { formatTimeAgo } from "@/lib/dates"
import { card, primaryButton } from "./bits"
import DiscardDraftButton from "./DiscardDraftButton"

// One unfinished draft on the Your plans "Drafts" tab
const DraftCard = ({ draft }: { draft: DraftListItem }) => (
    <article className={`${card} flex min-w-0 flex-col gap-4 p-4 sm:p-6`}>
        <div className="flex min-w-0 items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                <FilePen className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
                <h2 className="font-heading text-xl font-bold wrap-break-word">
                    <Link href={draft.href} className="hover:underline">
                        {draft.title}
                    </Link>
                </h2>
                <p className="text-[13px] text-slate-500">Edited {formatTimeAgo(draft.updatedAt)}</p>
            </div>
        </div>

        <p
            className={`self-start rounded-full px-2.5 py-1 text-xs font-bold ${draft.status === "outlined" ? "bg-brand-soft text-brand-ink" : "bg-slate-100 text-slate-700"}`}
        >
            {draft.stage}
        </p>

        <div className="mt-auto flex flex-wrap items-center justify-end gap-3">
            <DiscardDraftButton draftId={draft.id} title={draft.title} />
            <Link href={draft.href} className={primaryButton}>
                {draft.status === "outlined" ? "Review outline" : "Continue"}
                <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
        </div>
    </article>
)

export default DraftCard
