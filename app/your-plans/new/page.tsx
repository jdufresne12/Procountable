import { notFound, redirect } from "next/navigation"
import { z } from "zod"
import Link from "next/link"
import { ArrowRight, FilePen } from "lucide-react"
import { getDraft, getDrafts } from "@/lib/server/drafts"
import { formatTimeAgo } from "@/lib/dates"
import { starterIds, starterPrompt } from "@/lib/plans/starters"
import StarterGoals from "@/components/plans/StarterGoals"
import { NewPlanHeading } from "@/components/new-plan/NewPlanHeading"
import { startDraft } from "./actions"
import { NewPlanWorkspace } from "@/components/new-plan/NewPlanWorkspace"
import type { IntakeUIMessage } from "@/lib/ai/intake-tools"
import { card, primaryButton } from "@/components/plans/bits"

export default async function NewPlanPage(props: PageProps<"/your-plans/new">) {
    const { draft: draftParam, starter: starterParam } = await props.searchParams

    let content
    if (typeof draftParam !== "string") {
        const drafts = (await getDrafts()).slice(0, 3)
        content = (
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
                <NewPlanHeading />
                <form action={startDraft} className={`${card} flex flex-col items-start gap-4 p-6`}>
                    <p className="text-[15px] text-slate-600">Tell the AI what you want to learn. It&apos;ll ask a few questions, then draft a plan.</p>
                    <button type="submit" className={primaryButton}>Start</button>
                </form>

                <StarterGoals />

                {drafts.length > 0 && (
                    <section aria-labelledby="drafts-heading" className="flex flex-col gap-3">
                        <div className="flex items-baseline justify-between gap-3">
                            <h2 id="drafts-heading" className="text-[13px] font-bold tracking-[0.08em] text-slate-500 uppercase">
                                Or pick up where you left off
                            </h2>
                            <Link href="/your-plans?tab=drafts" className="text-sm font-semibold text-brand-ink hover:underline">
                                All drafts
                            </Link>
                        </div>
                        <ul className={`${card} flex flex-col divide-y divide-slate-100 overflow-hidden`}>
                            {drafts.map((d) => (
                                <li key={d.id}>
                                    <Link href={d.href} className="flex items-center gap-3 p-4 hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand">
                                        <FilePen className="size-5 shrink-0 text-slate-500" aria-hidden="true" />
                                        <span className="flex min-w-0 flex-1 flex-col">
                                            <span className="truncate font-semibold">{d.title}</span>
                                            <span className="text-[13px] text-slate-500">
                                                {d.stage} · edited {formatTimeAgo(d.updatedAt)}
                                            </span>
                                        </span>
                                        <ArrowRight className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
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
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:py-10">
            {content}
        </main>
    )
}