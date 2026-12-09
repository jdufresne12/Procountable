import Link from "next/link"
import { ArrowRight, FilePen } from "lucide-react"
import type { DraftListItem } from "@/lib/server/drafts"
import { formatTimeAgo } from "@/lib/dates"
import { cn } from "cn"
import { card, focusRing, primaryButton } from "./bits"
import DiscardDraftButton from "./DiscardDraftButton"

// One unfinished draft on the Your plans "Drafts" tab
const DraftCard = ({ draft }: { draft: DraftListItem }) => (
    <article className={cn(card, "flex min-w-0 flex-col gap-4 border-dashed p-4 sm:p-6")}>
        <div className="flex min-w-0 items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border-2 border-edge bg-brand-soft text-brand-ink">
                <FilePen className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
                <h2 className="font-heading text-xl font-bold wrap-break-word">
                    <Link href={draft.href} className={cn("rounded-md underline-offset-4 hover:underline", focusRing)}>
                        {draft.title}
                    </Link>
                </h2>
                <p className="text-[13px] text-muted-foreground">Edited {formatTimeAgo(draft.updatedAt)}</p>
            </div>
        </div>

        <p
            className={cn(
                "self-start rounded-full border-2 border-edge px-2.5 py-0.5 text-xs font-bold",
                draft.status === "outlined" ? "bg-sun text-on-bright" : "bg-card text-foreground"
            )}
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
