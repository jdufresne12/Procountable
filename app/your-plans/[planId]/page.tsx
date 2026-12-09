import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, CalendarDays, Check, Clock, Layers, PartyPopper, RefreshCcw, RotateCcw, X } from "lucide-react"
import { cn } from "cn"
import { formatDayLabel, formatISOToShortDate, formatMinutes, formatShortDate, weeksBetween } from "@/lib/dates"
import { getPlanActivity, getPlanSummary, type PlanSection } from "@/lib/server/plans"
import { getSectionSteps, lessonHref, planProgress } from "@/lib/helpers"
import {
    Breadcrumbs,
    OutcomeBadge,
    PlanStatusBadge,
    SectionMark,
    card,
    darkButton,
    eyebrow,
    pageTitle,
    primaryButton,
    secondaryButton,
} from "@/components/plans/bits"
import { PLAN_COLOR_STYLES } from "@/lib/plan-colors"
import { buttonVariants } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { badgeVariants } from "@/components/ui/badge"
import PauseResumeButton from "@/components/plans/PauseResumeButton"

export default async function PlanPage(props: PageProps<"/your-plans/[planId]">) {
    const { planId } = await props.params
    const [plan, activity] = await Promise.all([getPlanSummary(planId), getPlanActivity(planId)])
    if (!plan) notFound()

    const { current, done: doneCount, percent: progress } = planProgress(plan.sections, plan.rules.masteryCheck)
    const results = plan.sections.filter((s) => s.mastery)
    const weeks = Array.from(new Set(plan.sections.map((s) => s.week))).sort((a, b) => a - b)
    const c = PLAN_COLOR_STYLES[plan.color]
    // The sun button would disappear on the light plan colours, so those get the ink one
    const heroCta = plan.color === "sun" || plan.color === "lime" || plan.color === "mint" ? "ink" : "sun"

    return (
        <main className="page flex flex-col gap-7 py-6 sm:py-8 lg:py-10">
            {/* Header: a big card in the plan's own colour */}
            <header className="flex flex-col gap-5">
                <Breadcrumbs items={[{ label: "Your plans", href: "/your-plans" }, { label: plan.name }]} />

                <div className={cn("flex flex-col gap-6 rounded-[28px] border-2 border-edge p-5 shadow-hard-lg sm:p-8", c.solid, c.fg)}>
                    <div className="flex flex-wrap items-start justify-between gap-5">
                        <div className="flex min-w-0 max-w-3xl flex-1 basis-80 flex-col gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <PlanStatusBadge {...plan} />
                            </div>
                            <h1 className={cn(pageTitle, "lg:text-display")}>
                                {plan.name}
                            </h1>
                            <p className="max-w-2xl text-base font-medium opacity-90 sm:text-lg">{plan.goal}</p>
                            <ul className="flex flex-wrap gap-2 pt-1 text-sm">
                                <MetaChip icon={CalendarDays}>
                                    {formatShortDate(plan.startDate)} – {formatShortDate(plan.endDate)} ·{" "}
                                    {weeksBetween(plan.startDate, plan.endDate)} weeks
                                </MetaChip>
                                <MetaChip icon={Clock}>{plan.hoursPerWeek} hours / week</MetaChip>
                                <MetaChip icon={Layers}>{plan.sections.length} sections</MetaChip>
                            </ul>
                        </div>

                        <div className="flex flex-wrap gap-2 sm:justify-end">
                            {plan.lifecycle === "active" && current && (
                                <>
                                    <PauseResumeButton planId={plan.id} lifecycle="active" />
                                    <Link href={lessonHref(plan.id, current.number)} className={buttonVariants({ variant: heroCta })}>
                                        Continue section {current.number}
                                        <ArrowRight className="size-4" aria-hidden="true" />
                                    </Link>
                                </>
                            )}
                            {plan.lifecycle === "paused" && <PauseResumeButton planId={plan.id} lifecycle="paused" />}
                            {plan.lifecycle === "completed" && (
                                <Link href="/your-plans/new" className={buttonVariants({ variant: heroCta })}>
                                    Start a follow-up plan
                                </Link>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
                        <div className="flex flex-col">
                            <span className="font-heading text-6xl leading-none font-bold tracking-tighter tabular-nums">{progress}%</span>
                            <span className="text-sm font-semibold opacity-90">complete</span>
                        </div>
                        <div className="flex min-w-0 flex-1 basis-60 flex-col gap-2">
                            <Progress value={progress} label="Plan progress" trackClassName="bg-card" fillClassName="bg-mint" />
                            <span className="text-sm font-semibold opacity-90">
                                {doneCount} of {plan.sections.length} sections done
                                {current ? ` · now on ${current.title}` : ""}
                            </span>
                        </div>
                    </div>
                </div>

                {plan.lifecycle === "completed" && (
                    <div className="flex animate-rise-in items-center gap-3 rounded-2xl border-2 border-edge bg-sun px-5 py-4 text-on-bright">
                        <PartyPopper className="size-6 shrink-0" aria-hidden="true" />
                        <p className="text-sm font-semibold">You finished every section. That&apos;s a whole plan, start to end. Nicely done.</p>
                    </div>
                )}

                {plan.lifecycle === "active" && plan.schedule === "behind" && (
                    <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-coral bg-coral-soft px-5 py-4">
                        <p className="min-w-60 flex-1 text-sm text-coral-ink">
                            <strong>{`${plan.daysBehind ?? 1} day${plan.daysBehind === 1 ? "" : "s"} behind`}. </strong>
                            Rebalancing spreads the missed sessions over the coming
                            weeks and keeps your end date of {formatShortDate(plan.endDate)}.
                        </p>
                        <button type="button" className={darkButton}>
                            <RefreshCcw className="size-4" aria-hidden="true" />
                            Rebalance schedule
                        </button>
                    </div>
                )}
            </header>

            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
                {/* Roadmap */}
                <section aria-labelledby="sections-heading" className="flex flex-col gap-5">
                    <h2 id="sections-heading" className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
                        The roadmap
                    </h2>

                    {weeks.map((week) => (
                        <div key={week} className="flex flex-col gap-3">
                            <h3 className={eyebrow}>Week {week}</h3>
                            {/* A timeline: the marks sit in a left rail joined by a line */}
                            <ol className="flex flex-col">
                                {plan.sections
                                    .filter((s) => s.week === week)
                                    .map((s, i, list) => (
                                        <li key={s.number} className="relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3 pb-3 last:pb-0 sm:gap-4">
                                            <div className="relative flex justify-center pt-5">
                                                {i < list.length - 1 && (
                                                    <span
                                                        className={cn(
                                                            "absolute top-5 -bottom-5 w-0.5",
                                                            s.status === "done" ? "bg-edge" : "border-l-2 border-dashed border-border-strong"
                                                        )}
                                                        aria-hidden="true"
                                                    />
                                                )}
                                                <span className="relative">
                                                    <SectionMark status={s.status} size="lg" />
                                                </span>
                                            </div>
                                            <SectionRow planId={plan.id} section={s} masteryCheck={plan.rules.masteryCheck} />
                                        </li>
                                    ))}
                            </ol>
                        </div>
                    ))}
                </section>

                {/* Side column */}
                <aside className="flex flex-col gap-5">
                    {activity.upcoming?.length > 0 && (
                        <section aria-labelledby="upcoming-heading" className={cn(card, "flex flex-col gap-3 p-5")}>
                            <h2 id="upcoming-heading" className="font-heading text-lg font-bold">
                                Coming up
                            </h2>
                            <ul className="flex flex-col gap-2">
                                {activity.upcoming.map((u) => (
                                    <li key={u.date + u.label} className="flex items-center gap-3 rounded-2xl bg-muted p-3">
                                        <span className={cn("w-1.5 self-stretch rounded-full", c.solid)} aria-hidden="true" />
                                        <span className="w-18 shrink-0 text-xs font-bold text-muted-foreground">{formatDayLabel(u.date)}</span>
                                        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{u.label}</span>
                                        <span className="text-xs font-semibold text-muted-foreground tabular-nums">{formatMinutes(u.minutes)}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    <section aria-labelledby="redo-heading" className={cn(card, "flex flex-col gap-3 p-5")}>
                        <div className="flex items-center justify-between gap-3">
                            <h2 id="redo-heading" className="font-heading text-lg font-bold">
                                Redo queue
                            </h2>
                            <span className="min-w-7 rounded-full border-2 border-edge bg-sun px-2 py-0.5 text-center text-xs font-bold text-on-bright tabular-nums">
                                {activity.redo?.length || 0}
                            </span>
                        </div>
                        {activity.redo.some((r) => r.due) && (
                            <Link href="/redo" className={cn(buttonVariants({ variant: "sun", size: "sm" }), "self-start")}>
                                Review {activity.redo.filter((r) => r.due).length} due now
                                <ArrowRight className="size-4" aria-hidden="true" />
                            </Link>
                        )}
                        {activity.redo?.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Nothing to redo. Missed questions show up here.</p>
                        ) : (
                            <ul className="flex flex-col gap-2">
                                {activity.redo?.map((r) => (
                                    <li key={r.id} className="flex items-start gap-3 rounded-2xl bg-muted p-3">
                                        <RotateCcw className={cn("mt-0.5 size-4 shrink-0", r.due ? "text-coral-ink" : "text-muted-foreground")} aria-hidden="true" />
                                        <span className="min-w-0 flex-1 text-sm">
                                            {r.prompt}
                                            <span className="block text-xs text-muted-foreground">
                                                {r.section ? `From section ${r.section} · ` : ""}
                                                {r.due ? "Due now" : `Back on ${formatShortDate(r.nextReviewOn)}`}
                                            </span>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section aria-labelledby="results-heading" className={cn(card, "flex flex-col gap-3 p-5")}>
                        <h2 id="results-heading" className="font-heading text-lg font-bold">
                            Mastery checks
                        </h2>
                        {results.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Results appear here after each section&apos;s check.</p>
                        ) : (
                            <ul className="flex flex-col gap-2">
                                {results.map((s) => (
                                    <li key={s.number} className="flex items-center justify-between gap-3 rounded-2xl bg-muted p-3">
                                        <span className="min-w-0 text-sm">
                                            <span className="block truncate font-semibold">
                                                {s.number}. {s.title}
                                            </span>
                                            <span className="text-xs text-muted-foreground">{formatISOToShortDate(s.mastery!.takenOn)}</span>
                                        </span>
                                        <OutcomeBadge outcome={s.mastery!.outcome} />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section aria-labelledby="rules-heading" className={cn(card, "flex flex-col gap-3 p-5")}>
                        <h2 id="rules-heading" className="font-heading text-lg font-bold">
                            Plan rules
                        </h2>
                        <ul className="flex flex-col gap-2.5 text-sm">
                            <Rule on={plan.rules.masteryCheck}>Mastery check before each new section</Rule>
                            <Rule on={!!plan.rules.reminderTime}>
                                {plan.rules.reminderTime ? `Email reminder at ${plan.rules.reminderTime}` : "No reminders"}
                            </Rule>
                            <Rule on={plan.rules.allowSkipping}>
                                {plan.rules.allowSkipping ? "Skipping allowed (logged)" : "Sections can't be skipped"}
                            </Rule>
                        </ul>
                        <Link href={`/your-plans/${plan.id}/edit`} className={cn(secondaryButton, "mt-1")}>
                            Edit plan
                        </Link>
                    </section>
                </aside>
            </div>
        </main>
    )
}

function MetaChip({ icon: Icon, children }: { icon: typeof Clock; children: React.ReactNode }) {
    return (
        <li className="inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-edge bg-card px-3 font-semibold text-foreground">
            <Icon className="size-4 text-brand-ink" aria-hidden="true" />
            {children}
        </li>
    )
}

function Rule({ on, children }: { on: boolean; children: React.ReactNode }) {
    return (
        <li className="flex items-center gap-2.5">
            <span
                className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border-2",
                    on ? "border-edge bg-mint text-on-bright" : "border-border-strong text-muted-foreground"
                )}
            >
                {on ? <Check className="size-3" strokeWidth={3} aria-hidden="true" /> : <X className="size-3" strokeWidth={3} aria-hidden="true" />}
            </span>
            {children}
        </li>
    )
}

const stepTitles: Record<LessonStep, string> = { learn: "Learn", practice: "Practice", check: "Mastery check" }

function SectionRow({ planId, section: s, masteryCheck }: { planId: string; section: PlanSection; masteryCheck: boolean }) {
    const href = lessonHref(planId, s.number)
    const isCurrent = s.status === "current"
    const isLocked = s.status === "locked"

    return (
        <article
            className={cn(
                "flex flex-wrap items-start gap-3 rounded-3xl p-4 sm:gap-4 sm:p-5",
                isCurrent && "border-2 border-edge bg-card shadow-hard",
                s.status === "done" && "border-2 border-border bg-card",
                isLocked && "border-2 border-dashed border-border-strong"
            )}
        >
            <div className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
                <span className={cn(eyebrow, isCurrent && "text-brand-ink")}>
                    Section {s.number}
                    {isCurrent && " · You're here"}
                </span>
                <h4 className={cn("font-heading font-bold", isCurrent ? "text-xl sm:text-2xl" : "text-lg", isLocked && "text-muted-foreground")}>
                    {isLocked ? (
                        s.title
                    ) : (
                        <Link href={href} className="rounded-md underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                            {s.title}
                        </Link>
                    )}
                </h4>
                <p className="text-sm text-muted-foreground">{s.summary}</p>
                <p className="text-xs font-medium text-subtle-foreground">
                    About {formatMinutes(s.minutes)} · {s.objectives.length} goals
                </p>
                {s.skippedAt && s.skipReason && <p className="text-xs text-muted-foreground">Skipped: {s.skipReason}</p>}

                {isCurrent && (
                    <ol className="mt-3 flex flex-wrap gap-2">
                        {getSectionSteps(s, masteryCheck).map((step) => (
                            <li
                                key={step.step}
                                className={cn(
                                    "inline-flex h-8 items-center gap-1.5 rounded-full border-2 px-3 text-xs font-bold",
                                    step.state === "done" && "border-edge bg-mint text-on-bright",
                                    step.state === "current" && "border-edge bg-primary text-primary-foreground",
                                    step.state === "locked" && "border-dashed border-border-strong text-muted-foreground"
                                )}
                            >
                                {step.state === "done" && <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />}
                                {stepTitles[step.step]}
                                <span className="sr-only">
                                    {step.state === "done" ? "(done)" : step.state === "current" ? "(in progress)" : "(locked)"}
                                </span>
                            </li>
                        ))}
                    </ol>
                )}
            </div>

            {/* Phones: drops under the text. Wider: sits on the right. */}
            <div className="flex w-full flex-row flex-wrap items-center gap-3 sm:w-auto sm:shrink-0 sm:flex-col sm:items-end sm:gap-2 sm:self-center">
                {s.status === "done" && (
                    <>
                        {s.skippedAt ? (
                            <span className={cn(badgeVariants({ tone: "outline" }))}>Skipped</span>
                        ) : (
                            s.mastery && <OutcomeBadge outcome={s.mastery.outcome} />
                        )}
                        <Link href={href} className={buttonVariants({ variant: "link" })}>
                            Review
                        </Link>
                    </>
                )}
                {isCurrent && (
                    <Link href={href} className={primaryButton}>
                        Continue
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                )}
                {isLocked && <span className="text-xs font-medium text-muted-foreground">Unlocks after section {s.number - 1}</span>}
            </div>
        </article>
    )
}
