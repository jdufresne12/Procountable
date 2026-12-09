import { notFound, redirect } from "next/navigation"
import { z } from "zod"
import Link from "next/link"
import { ArrowRight, FilePen, Sparkles } from "lucide-react"
import { cn } from "cn"
import { getDraft, getDrafts } from "@/lib/server/drafts"
import { formatTimeAgo } from "@/lib/dates"
import { starterIds, starterPrompt } from "@/lib/plans/starters"
import StarterGoals from "@/components/plans/StarterGoals"
import { NewPlanHeading } from "@/components/new-plan/NewPlanHeading"
import { startDraft } from "./actions"
import { NewPlanWorkspace } from "@/components/new-plan/NewPlanWorkspace"
import type { IntakeUIMessage } from "@/lib/ai/intake-tools"
import { card, eyebrow, primaryButton } from "@/components/plans/bits"
import { buttonVariants } from "@/components/ui/button"

export default async function NewPlanPage(props: PageProps<"/your-plans/new">) {
    const { draft: draftParam, starter: starterParam } = await props.searchParams

    let content
    if (typeof draftParam !== "string") {
        const drafts = (await getDrafts()).slice(0, 3)
        content = (
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
                <NewPlanHeading />
                <form action={startDraft} className={cn(card, "flex flex-col items-start gap-5 p-5 shadow-hard-lg sm:flex-row sm:items-center sm:p-8")}>
                    <span className="flex size-14 shrink-0 animate-pop-in items-center justify-center rounded-2xl border-2 border-edge bg-sun text-on-bright">
                        <Sparkles className="size-6" aria-hidden="true" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <p className="font-heading text-xl font-bold">Chat it out, get a plan</p>
                        <p className="text-[15px] text-muted-foreground">Tell the AI what you want to learn. It&apos;ll ask a few questions, then draft a weekly plan you can edit.</p>
                    </div>
                    <button type="submit" className={cn(primaryButton, "h-13 w-full px-7 text-base sm:w-auto")}>
                        Start
                        <ArrowRight className="size-5" aria-hidden="true" />
                    </button>
                </form>

                <StarterGoals />

                {drafts.length > 0 && (
                    <section aria-labelledby="drafts-heading" className="flex flex-col gap-3">
                        <div className="flex items-baseline justify-between gap-3">
                            <h2 id="drafts-heading" className={eyebrow}>
                                Or pick up where you left off
                            </h2>
                            <Link href="/your-plans?tab=drafts" className={cn(buttonVariants({ variant: "link" }), "text-sm")}>
                                All drafts
                            </Link>
                        </div>
                        <ul className={cn(card, "flex flex-col divide-y-2 divide-border overflow-hidden")}>
                            {drafts.map((d) => (
                                <li key={d.id}>
                                    <Link href={d.href} className="group flex items-center gap-3 p-4 transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-edge bg-brand-soft text-brand-ink">
                                            <FilePen className="size-4.5" aria-hidden="true" />
                                        </span>
                                        <span className="flex min-w-0 flex-1 flex-col">
                                            <span className="truncate font-semibold">{d.title}</span>
                                            <span className="text-[13px] text-muted-foreground">
                                                {d.stage} · edited {formatTimeAgo(d.updatedAt)}
                                            </span>
                                        </span>
                                        <ArrowRight className="size-4 shrink-0 text-subtle-foreground transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden="true" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        )
    } else {
        const draftId = z.uuid().safeParse(draftParam)
        if (!draftId.success) notFound()
        const draft = await getDraft(draftId.data)
        if (!draft) notFound()
        if (draft.status === "committed" && draft.planId) redirect(`/your-plans/${draft.planId}`)

        // A starter chip: only sent while the chat is still empty
        const starter = z.enum(starterIds).safeParse(starterParam)
        const initialPrompt = starter.success && draft.messages.length === 0 ? starterPrompt(starter.data) : undefined

        content = (
            <NewPlanWorkspace
                key={draft.id}
                draftId={draft.id}
                initialMessages={draft.messages as IntakeUIMessage[]}
                initialIntake={draft.intake}
                initialOutline={draft.draft}
                initialPrompt={initialPrompt}
            />
        )
    }

    return (
        <main className="page flex flex-col gap-6 py-6 sm:py-8 lg:py-10">
            {content}
        </main>
    )
}