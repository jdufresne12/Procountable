import { notFound, redirect } from "next/navigation"
import { z } from "zod"
import { getDraft } from "@/lib/server/drafts"
import { startDraft } from "./actions"
import { NewPlanWorkspace } from "@/components/new-plan/NewPlanWorkspace"
import type { IntakeUIMessage } from "@/lib/ai/intake-tools"
import { Breadcrumbs, card, primaryButton } from "@/components/plans/bits"

export default async function NewPlanPage(props: PageProps<"/your-plans/new">) {
    const { draft: draftParam } = await props.searchParams

    let content
    if (typeof draftParam !== "string") {
        content = (
            <form action={startDraft} className={`${card} mx-auto flex w-full max-w-3xl flex-col items-start gap-4 p-6`}>
                <p className="text-[15px] text-slate-600">Tell the AI what you want to learn. It'll ask a few questions, then draft a plan.</p>
                <button type="submit" className={primaryButton}>Start</button>
            </form>
        )
    } else {
        const draftId = z.uuid().safeParse(draftParam)
        if (!draftId.success) notFound()
        const draft = await getDraft(draftId.data)
        if (!draft) notFound()
        if (draft.status === "committed" && draft.planId) redirect(`/your-plans/${draft.planId}`)

        content = (
            <NewPlanWorkspace
                key={draft.id}
                draftId={draft.id}
                initialMessages={draft.messages as IntakeUIMessage[]}
                initialIntake={draft.intake}
                initialOutline={draft.draft}
            />
        )
    }

    return (
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:py-10">
            <header className="flex flex-col gap-3">
                {/* <Breadcrumbs items={[{ label: "Your plans", href: "/your-plans" }, { label: "New plan" }]} /> */}
                <div className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-bold tracking-[0.08em] text-brand-ink uppercase">New learning plan</span>
                    <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">What do you want to learn?</h1>
                </div>
            </header>
            {content}
        </main>
    )
}