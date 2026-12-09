import Link from "next/link"
import { ArrowRight, Check, Lock, Sparkles } from "lucide-react"
import { cn } from "cn"
import { formatDayLabel, formatMinutes } from "@/lib/dates"
import type { DashboardUpNext } from "@/lib/server/dashboard"
import { PLAN_COLOR_STYLES } from "@/lib/plan-colors"
import { buttonVariants } from "@/components/ui/button"
import { liftGroup } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import RefreshWhilePreparing from "./RefreshWhilePreparing"

const stepTitles: Record<LessonStep, string> = { learn: "Learn", practice: "Practice", check: "Mastery check" }

// The dashboard's focal point, in the plan's own colour (every plan colour has a text colour
// that passes AA on its solid fill, so this works for all ten). The whole card is the click target.
const UpNextCard = ({ upNext, color }: { upNext: DashboardUpNext; color: PlanColor }) => {
    const { section } = upNext
    const c = PLAN_COLOR_STYLES[color]
    const preparing = section.contentStatus !== "ready"
    const failed = section.contentStatus === "failed"
    const when = upNext.todayMinutes
        ? `${formatMinutes(upNext.todayMinutes)} today`
        : upNext.nextDate
            ? formatDayLabel(upNext.nextDate)
            : "Whenever you're ready"

    return (
        // The still wrapper takes the hover and press; only the card inside moves (see components/ui/card.tsx)
        <div className={cn(liftGroup, "flex min-w-0")}>
        <article
            className={cn(
                "relative flex min-w-0 flex-1 flex-col gap-6 rounded-[28px] border-2 border-edge p-5 shadow-hard-lg sm:p-7",
                "transition-[translate,box-shadow] duration-150 ease-out group-hover/lift:-translate-x-0.5 group-hover/lift:-translate-y-0.5 group-active/lift:translate-x-[7px] group-active/lift:translate-y-[7px] group-active/lift:shadow-none",
                c.solid,
                c.fg
            )}
        >
            <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-7 items-center rounded-full border-2 border-edge bg-sun px-3 text-xs font-bold text-on-bright">
                    Up next · {when}
                </span>
                <span className="min-w-0 truncate text-sm font-semibold opacity-90">
                    {upNext.planName} · Section {section.number} of {upNext.total}
                </span>
            </div>

            <h2 className="font-heading text-[28px] leading-[1.1] font-bold tracking-tight wrap-break-word sm:text-4xl">{section.title}</h2>

            <ol className={cn("grid gap-2", upNext.steps.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
                {upNext.steps.map((step, i) => (
                    <li
                        key={step.step}
                        className={cn(
                            "flex h-11 min-w-0 items-center gap-1.5 rounded-2xl border-2 px-2 sm:gap-2 text-xs font-semibold sm:h-12 sm:px-3 sm:text-sm",
                            step.state === "done" && "border-edge bg-mint text-on-bright",
                            step.state === "current" && "border-edge bg-card text-foreground",
                            step.state === "locked" && "border-current/30 opacity-75"
                        )}
                    >
                        {step.state === "done" && <Check className="size-4 shrink-0" strokeWidth={3} aria-hidden="true" />}
                        {step.state === "current" && (
                            <span className="hidden size-5 shrink-0 items-center justify-center rounded-full bg-foreground text-[11px] text-background sm:flex">
                                {i + 1}
                            </span>
                        )}
                        {step.state === "locked" && <Lock className="size-4 shrink-0" aria-hidden="true" />}
                        {/* "Mastery check" doesn't fit a third of a phone screen */}
                        <span className="truncate">
                            {step.step === "check" ? (
                                <>
                                    <span className="sm:hidden">Check</span>
                                    <span className="hidden sm:inline">{stepTitles.check}</span>
                                </>
                            ) : (
                                stepTitles[step.step]
                            )}
                        </span>
                        <span className="sr-only">
                            {step.state === "done" ? "(done)" : step.state === "current" ? "(in progress)" : "(locked)"}
                        </span>
                    </li>
                ))}
            </ol>

            {/* The background job finishes on its own; keep checking until it does (not when it failed) */}
            {preparing && !failed && <RefreshWhilePreparing />}

            {preparing && (
                <p className="inline-flex items-center gap-2 self-start rounded-xl border-2 border-edge bg-card px-3 py-2 text-sm font-semibold text-foreground">
                    {failed ? (
                        <>
                            <Sparkles className="size-4 text-coral-ink" aria-hidden="true" />
                            The lesson didn&apos;t generate. Open it to try again.
                        </>
                    ) : (
                        <>
                            <Spinner className="size-4 text-brand-ink" />
                            Writing your lesson. It&apos;ll be ready in a minute or two.
                        </>
                    )}
                </p>
            )}

            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-0.5">
                    <span className="font-heading text-6xl leading-none font-bold tracking-tighter tabular-nums">{upNext.percent}%</span>
                    <span className="text-sm font-semibold opacity-90">of the plan done</span>
                </div>
                {/* The link covers the whole card (::after), so the card is one big target. The button must not
                    move on its own: a moved element becomes the box its ::after is sized to, so the overlay would
                    shrink to the button, the hover would end, and it would flicker. It rides along with the card. */}
                <Link
                    href={upNext.href}
                    className={cn(
                        buttonVariants({ variant: "sun", size: "lg" }),
                        "w-full translate-none! shadow-hard-sm! after:absolute after:inset-0 after:rounded-[28px] after:content-[''] sm:w-auto"
                    )}
                >
                    {failed ? "Open and retry" : section.status === "current" && upNext.steps[0].state === "current" ? "Start" : "Continue"}
                    <ArrowRight className="size-5" strokeWidth={2.5} aria-hidden="true" />
                </Link>
            </div>
        </article>
        </div>
    )
}

export default UpNextCard
