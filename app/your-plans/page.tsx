import Link from "next/link"
import { ArrowRight, FilePen, Pause, Plus, RefreshCcw, Trophy } from "lucide-react"
import { cn } from "cn"
import { getPlans, type PlanListItem } from "@/lib/server/plans"
import { getDrafts } from "@/lib/server/drafts"
import DraftCard from "@/components/plans/DraftCard"
import { planHref, lessonHref, planProgress } from "@/lib/helpers"
import { formatDayLabel, formatShortDate, weeksBetween } from "@/lib/dates"
import { PlanStatusBadge, card, darkButton, focusRing, pageTitle, primaryButton, secondaryButton } from "@/components/plans/bits"
import { PLAN_COLOR_STYLES } from "@/lib/plan-colors"
import { Progress } from "@/components/ui/progress"
import { TabLink, TabList } from "@/components/ui/tabs"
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
        <main className="page flex flex-col gap-7 py-6 sm:py-8 lg:py-10">
            <header className="flex flex-wrap items-end justify-between gap-5">
                <div className="flex flex-col gap-3">
                    <h1 className={cn(pageTitle, "lg:text-display")}>
                        Your <span className="highlight">plans</span>
                    </h1>
                    <p className="text-[15px] text-muted-foreground">
                        {counts.active} active · {counts.paused} paused · {counts.completed} completed
                        {counts.drafts > 0 && ` · ${counts.drafts} draft${counts.drafts === 1 ? "" : "s"}`}
                    </p>
                </div>

                {/* 2x2 on phones so all four tabs stay visible (a sideways scroll hid Drafts) */}
                <TabList aria-label="Plan status" className="grid w-full grid-cols-2 sm:flex sm:w-auto">
                    {tabs.map((t) => (
                        <TabLink
                            key={t.id}
                            href={t.id === "active" ? "/your-plans" : `/your-plans?tab=${t.id}`}
                            active={t.id === tab}
                            count={counts[t.id]}
                            className="flex-1 sm:flex-none"
                        >
                            {t.label}
                        </TabLink>
                    ))}
                </TabList>
            </header>

            {/* Two columns only when there are cards to pair; the lone "Start a new plan" tile stays full width */}
            <div className={cn("grid grid-cols-1 gap-6", (visible.length > 0 || (tab === "drafts" && drafts.length > 0)) && "lg:grid-cols-2")}>
                {visible.map((plan) => (
                    <PlanCard key={plan.id} plan={plan} />
                ))}

                {tab === "drafts" && drafts.map((draft) => <DraftCard key={draft.id} draft={draft} />)}

                {tab === "active" && (
                    <Link
                        href="/your-plans/new"
                        className={cn(
                            "group flex min-h-56 flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-border-strong p-6 text-center transition-[border-color,background-color] duration-150 hover:border-edge hover:bg-card",
                            focusRing
                        )}
                    >
                        <span className="flex size-14 items-center justify-center rounded-2xl border-2 border-edge bg-sun text-on-bright shadow-hard-sm transition-transform duration-200 ease-out-quint group-hover:-rotate-6 group-active:scale-95">
                            <Plus className="size-6" strokeWidth={2.5} aria-hidden="true" />
                        </span>
                        <span className="font-heading text-xl font-bold">Start a new plan</span>
                        <span className="text-sm text-muted-foreground">Tell the AI what you want to learn</span>
                    </Link>
                )}

                {counts[tab] === 0 && tab !== "active" && <EmptyTab tab={tab} />}
            </div>
        </main>
    )
}

const emptyCopy = {
    paused: { icon: Pause, title: "Nothing on pause", body: "Need a break from a plan? Pause it from its settings and it waits here, schedule and all." },
    completed: { icon: Trophy, title: "Your trophy shelf", body: "Finish every section of a plan and it lands here with its results." },
    drafts: { icon: FilePen, title: "No drafts", body: "Plans you start but don't commit show up here, so you can pick up where you left off." },
} as const

function EmptyTab({ tab }: { tab: keyof typeof emptyCopy }) {
    const { icon: Icon, title, body } = emptyCopy[tab]
    return (
        <div className={cn(card, "flex flex-col items-center gap-3 border-dashed border-border-strong px-6 py-12 text-center lg:col-span-2")}>
            <span className="flex size-14 animate-pop-in items-center justify-center rounded-2xl border-2 border-edge bg-brand-soft text-brand-ink">
                <Icon className="size-6" aria-hidden="true" />
            </span>
            <h2 className="font-heading text-xl font-bold">{title}</h2>
            <p className="max-w-sm text-[15px] text-muted-foreground">{body}</p>
            <Link href="/your-plans/new" className={cn(secondaryButton, "mt-2")}>
                <Plus className="size-4" aria-hidden="true" />
                Start a new plan
            </Link>
        </div>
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
    const c = PLAN_COLOR_STYLES[plan.color]
    const completed = plan.lifecycle === "completed"

    return (
        <article className={cn(card, "flex min-w-0 flex-col overflow-hidden shadow-hard", plan.lifecycle === "paused" && "shadow-none")}>
            {/* Header in the plan's own colour (paused plans keep only a stripe, so they read as resting) */}
            <div
                className={cn(
                    "flex items-start justify-between gap-3 border-b-2 border-edge px-4 py-4 sm:px-6",
                    plan.lifecycle === "paused" ? "bg-muted" : cn(c.solid, c.fg)
                )}
            >
                <div className="flex min-w-0 items-start gap-3">
                    {plan.lifecycle === "paused" && <span className={cn("mt-1 h-10 w-2.5 shrink-0 rounded-full border-2 border-edge", c.solid)} aria-hidden="true" />}
                    <div className="min-w-0">
                        <h2 className="font-heading text-xl leading-tight font-bold wrap-break-word sm:text-2xl">
                            <Link href={planHref(plan.id)} className={cn("rounded-md underline-offset-4 hover:underline", focusRing)}>
                                {plan.name}
                            </Link>
                        </h2>
                        <p className={cn("mt-1 text-[13px] font-medium wrap-break-word", plan.lifecycle === "paused" ? "text-muted-foreground" : "opacity-90")}>{meta}</p>
                    </div>
                </div>
                <PlanStatusBadge {...plan} />
            </div>

            <div className="flex flex-1 flex-col gap-5 p-4 sm:p-6">
                <div className="flex items-end gap-4">
                    <span className={cn("font-heading text-5xl leading-none font-bold tracking-tighter tabular-nums", completed ? "text-mint-ink" : c.ink)}>
                        {percent}%
                    </span>
                    {completed && (
                        <span className="mb-1 inline-flex h-8 items-center gap-1.5 rounded-full border-2 border-edge bg-sun px-3 text-xs font-bold text-on-bright">
                            <Trophy className="size-3.5" aria-hidden="true" /> Finished
                        </span>
                    )}
                </div>
                <div className="flex flex-col gap-2">
                    <Progress value={percent} label={`${plan.name} progress`} fillClassName={completed ? "bg-mint" : c.solid} />
                    <span className="truncate text-sm font-semibold">{progressLabel}</span>
                </div>

                <dl className="grid grid-cols-3 gap-2">
                    {stats.map((s) => (
                        <div key={s.k} className="flex min-w-0 flex-col justify-between gap-1 rounded-2xl bg-muted px-2.5 py-2.5 sm:px-3">
                            <dt className="text-xs leading-tight text-muted-foreground">{s.k}</dt>
                            <dd className="font-heading text-lg font-bold tabular-nums">{s.v}</dd>
                        </div>
                    ))}
                </dl>

                {plan.lifecycle === "active" && plan.schedule === "behind" && (
                    <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-coral bg-coral-soft px-4 py-3.5">
                        <p className="min-w-48 flex-1 text-sm font-medium text-coral-ink">
                            You missed a few sessions. Rebalancing spreads them over the coming weeks and keeps your end date.
                        </p>
                        <button type="button" className={darkButton}>
                            <RefreshCcw className="size-4" aria-hidden="true" />
                            Rebalance
                        </button>
                    </div>
                )}

                <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                    <span className="min-w-0 flex-1 basis-48 text-sm text-muted-foreground">
                        {plan.lifecycle === "active" && next ? (
                            <>
                                <span className="font-semibold text-foreground">Next: {formatDayLabel(next.date)}</span> · {next.label}
                            </>
                        ) : plan.lifecycle === "paused" ? (
                            "Resuming rebuilds your schedule"
                        ) : (
                            "Final results saved"
                        )}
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
            </div>
        </article>
    )
}
