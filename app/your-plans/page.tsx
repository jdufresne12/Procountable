import Link from "next/link"
import { ArrowRight, Plus, RefreshCcw } from "lucide-react"
import { getPlans, type PlanListItem } from "@/lib/server/plans"
import { getDrafts } from "@/lib/server/drafts"
import DraftCard from "@/components/plans/DraftCard"
import { planHref, lessonHref, planProgress } from "@/lib/helpers"
import { formatDayLabel, formatShortDate, weeksBetween } from "@/lib/dates"
import { PlanStatusBadge, PlanSwatch, ProgressBar, card, darkButton, focusRing, primaryButton, secondaryButton } from "@/components/plans/bits"
import { notFound } from "next/navigation"

const tabs = [
    { id: "active", label: "Active" },
    { id: "paused", label: "Paused" },
    { id: "completed", label: "Completed" },
    { id: "drafts", label: "Drafts" },
] as const

type TabId = (typeof tabs)[number]["id"]

export default async function YourPlansPage(props: PageProps<"/your-plans">) {
    const { tab: tabParam } = await props.searchParams
    const tab: TabId = tabs.some((t) => t.id === tabParam) ? (tabParam as TabId) : "active"

    const [allPlans, drafts] = await Promise.all([getPlans(), getDrafts()])
    if (!allPlans) notFound()

    const counts = Object.fromEntries(
        tabs.map((t) => [t.id, t.id === "drafts" ? drafts.length : allPlans.filter((p) => p.lifecycle === t.id).length])
    ) as Record<TabId, number>
    const visible = tab === "drafts" ? [] : allPlans.filter((p) => p.lifecycle === tab)

    return (
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-7 px-4 py-6 sm:px-6 sm:py-8 lg:py-10">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                    <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">Your plans</h1>
                    <p className="text-[15px] text-slate-500">
                        {counts.active} active · {counts.paused} paused · {counts.completed} completed
                        {counts.drafts > 0 && ` · ${counts.drafts} draft${counts.drafts === 1 ? "" : "s"}`}
                    </p>
                </div>

                <nav aria-label="Plan status" className="flex w-full overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1 sm:w-auto">
                    {tabs.map((t) => {
                        const isActive = t.id === tab
                        return (
                            <Link
                                key={t.id}
                                href={t.id === "active" ? "/your-plans" : `/your-plans?tab=${t.id}`}
                                aria-current={isActive ? "page" : undefined}
                                className={`inline-flex h-10 flex-1 shrink-0 items-center justify-center rounded-xl px-3 text-sm font-semibold whitespace-nowrap transition-colors sm:flex-none sm:px-4 ${focusRing} ${isActive ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                    }`}
                            >
                                {t.label} ({counts[t.id]})
                            </Link>
                        )
                    })}
                </nav>
            </header>

            <div className={`grid grid-cols-1 gap-5 lg:${visible.length > 0 && "grid-cols-2"}`}>
                {visible.map((plan) => (
                    <PlanCard key={plan.id} plan={plan} />
                ))}

                {tab === "drafts" && drafts.map((draft) => <DraftCard key={draft.id} draft={draft} />)}

                {tab === "active" && (
                    <Link
                        href="/your-plans/new"
                        className={`flex min-h-56 flex-col items-center justify-center gap-2.5 rounded-3xl border-2 border-dashed border-slate-300 p-6 text-center transition-colors hover:border-brand hover:bg-white ${focusRing}`}
                    >
                        <span className="flex size-13 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
                            <Plus className="size-6" strokeWidth={2.5} aria-hidden="true" />
                        </span>
                        <span className="font-heading text-lg font-bold">Start a new plan</span>
                        <span className="text-sm text-slate-500">Tell the AI what you want to learn</span>
                    </Link>
                )}

                {counts[tab] === 0 && tab !== "active" && (
                    <p className={`${card} p-8 text-center text-[15px] text-slate-500 lg:col-span-2`}>
                        {tab === "drafts" ? "No unfinished drafts. Plans you start but don't commit show up here." : `No ${tab} plans yet.`}
                    </p>
                )}
            </div>
        </main>
    )
}

function PlanCard({ plan }: { plan: PlanListItem }) {
    const { total, current, currentNumber, percent } = planProgress(plan.sections, plan.rules.masteryCheck)
    const done = plan.sections.filter((s) => s.status === "done")
    const checks = done.filter((s) => s.mastery && s.mastery.outcome !== "retry")
    const gaps = checks.filter((s) => s.mastery!.outcome === "pass-with-gaps").length
    const weeks = weeksBetween(plan.startDate, plan.endDate)

    const meta =
        plan.lifecycle === "completed"
            ? `${weeks} weeks · completed ${formatShortDate(plan.completedOn ?? plan.endDate)}`
            : plan.lifecycle === "paused"
                ? `Paused ${formatShortDate(plan.pausedOn ?? plan.startDate)} · ${weeks} weeks planned`
                : `${weeks} weeks · ${formatShortDate(plan.startDate)} – ${formatShortDate(plan.endDate)}`

    const progressLabel =
        plan.lifecycle === "completed"
            ? `${total} of ${total} sections`
            : `Section ${currentNumber} of ${total}${current ? `: ${current.title}` : ""}`

    const stats = plan.lifecycle === "completed"
        ? [
            { k: "Checks passed", v: `${checks.length}` },
            { k: "With gaps", v: `${gaps}` },
            { k: "Hours / week", v: `${plan.hoursPerWeek}` },
        ]
        : [
            { k: "Checks passed", v: `${checks.length} of ${done.length}` },
            { k: "Redo queue", v: `${plan.redoCount}` },
            { k: "Hours / week", v: `${plan.hoursPerWeek}` },
        ]

    const next = plan.next

    return (
        <article className={`${card} flex min-w-0 flex-col gap-4 p-4 sm:p-6`}>
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <PlanSwatch color={plan.color} className="h-11 w-3.5 rounded-md" />
                    <div className="min-w-0">
                        <h2 className="truncate font-heading text-xl font-bold">
                            <Link href={planHref(plan.id)} className="hover:underline">
                                {plan.name}
                            </Link>
                        </h2>
                        <p className="text-[13px] text-slate-500 wrap-break-word">{meta}</p>
                    </div>
                </div>
                <PlanStatusBadge {...plan} />
            </div>

            <div className="flex flex-col gap-2">
                <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate font-semibold">{progressLabel}</span>
                    <span className="font-bold">{percent}%</span>
                </div>
                <ProgressBar value={percent} color={plan.color} className="h-2.5" />
            </div>

            <dl className="grid grid-cols-3 gap-2">
                {stats.map((s) => (
                    <div key={s.k} className="flex min-w-0 flex-col gap-0.5 rounded-2xl bg-slate-50 px-2.5 py-2.5 sm:px-3">
                        <dt className="truncate text-xs text-slate-500">{s.k}</dt>
                        <dd className="text-[15px] font-bold">{s.v}</dd>
                    </div>
                ))}
            </dl>

            {plan.lifecycle === "active" && plan.schedule === "behind" && (
                <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-coral-soft px-4 py-3.5">
                    <p className="min-w-48 flex-1 text-sm text-coral-ink">
                        You missed a few sessions. Rebalancing spreads them over the coming weeks and keeps your end date.
                    </p>
                    <button type="button" className={darkButton}>
                        <RefreshCcw className="size-4" aria-hidden="true" />
                        Rebalance
                    </button>
                </div>
            )}

            <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                <span className="min-w-0 flex-1 basis-48 text-sm text-slate-600">
                    {plan.lifecycle === "active" && next
                        ? `Next: ${formatDayLabel(next.date)} · ${next.label}`
                        : plan.lifecycle === "paused"
                            ? "Resuming rebuilds your schedule"
                            : "Final results saved"}
                </span>

                {plan.lifecycle === "active" && current ? (
                    <Link href={lessonHref(plan.id, current.number)} className={primaryButton}>
                        Continue
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                ) : (
                    <Link href={planHref(plan.id)} className={secondaryButton}>
                        {plan.lifecycle === "paused" ? "Resume plan" : "Review"}
                    </Link>
                )}
            </div>
        </article>
    )
}
