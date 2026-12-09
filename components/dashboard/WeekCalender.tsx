import Link from "next/link"
import { Check, ChevronLeft, ChevronRight } from "lucide-react"
import { formatMinutes, formatWeekRange } from "@/lib/dates"
import { cn } from "cn"
import { PLAN_COLOR_STYLES } from "@/lib/plan-colors"
import { stepNames, type DashboardSession, type DashboardWeek } from "@/lib/server/dashboard"
import { buttonVariants } from "@/components/ui/button"
import { cardBase } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"

const weekdayLabels: Record<string, string> = { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" }

const navButton = buttonVariants({ variant: "secondary", size: "icon" })

// Week navigation is plain links (?week=-1 / ?week=1), so this stays a server component
const weekHref = (offset: number) => (offset === 0 ? "/" : `/?week=${offset}`)

// preview: sample sessions on the empty dashboard, faded behind a note, with no navigation
const WeekCalendar = ({ week, preview = false }: { week: DashboardWeek; preview?: boolean }) => {
    const { planned, done } = week.minutes
    const percent = planned ? Math.round((done / planned) * 100) : 0

    return (
        <section aria-labelledby="week-heading" className={cn(cardBase, "flex flex-col gap-4 p-4 sm:gap-5 sm:p-6")}>
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                    <h2 id="week-heading" className="font-heading text-2xl font-bold tracking-tight">
                        {formatWeekRange(week.monday)}
                    </h2>
                    {!preview && (
                        <div className="flex gap-1.5">
                            <Link href={weekHref(week.offset - 1)} aria-label="Previous week" className={navButton} scroll={false}>
                                <ChevronLeft className="size-4.5" aria-hidden="true" />
                            </Link>
                            {week.offset !== 0 && (
                                <Link href="/" className={buttonVariants({ variant: "secondary" })} scroll={false}>
                                    This week
                                </Link>
                            )}
                            <Link href={weekHref(week.offset + 1)} aria-label="Next week" className={navButton} scroll={false}>
                                <ChevronRight className="size-4.5" aria-hidden="true" />
                            </Link>
                        </div>
                    )}
                </div>

                {planned > 0 && (
                    <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:min-w-64">
                        <span className="text-sm text-muted-foreground">
                            <span className="font-bold text-foreground">{formatMinutes(done)}</span> of {formatMinutes(planned)} done this week
                        </span>
                        <Progress value={percent} label="This week's progress" fillClassName="bg-mint" />
                    </div>
                )}
            </div>

            {week.legend.length > 1 && (
                <ul className="flex flex-wrap gap-2 text-sm">
                    {week.legend.map((plan) => (
                        <li key={plan.id} className="inline-flex h-7 items-center gap-1.5 rounded-full border-2 border-edge bg-card px-2.5 text-xs font-bold">
                            <span className={cn("size-2.5 rounded-full", PLAN_COLOR_STYLES[plan.color].solid)} aria-hidden="true" />
                            {plan.name}
                        </li>
                    ))}
                </ul>
            )}

            <div className="relative">
                {preview && (
                    <p className="absolute inset-x-0 top-1/2 z-10 mx-auto w-fit max-w-[90%] -translate-y-1/2 rounded-2xl border-2 border-edge bg-sun px-4 py-3 text-center text-sm font-bold text-on-bright shadow-hard">
                        Your study sessions land here once you commit a plan
                    </p>
                )}
                {/* The sample days are decoration: hidden from screen readers, faded and not clickable */}
                <div aria-hidden={preview || undefined} className={preview ? "pointer-events-none opacity-45 select-none" : undefined}>
                    {/* Phones and tablets: one row per day, easy to scroll with a thumb */}
                    <ol className="flex flex-col gap-2 xl:hidden">
                        {week.days.map((day) => (
                            <li
                                key={day.date}
                                aria-current={day.isToday ? "date" : undefined}
                                className={cn("flex gap-3 rounded-2xl border-2 p-3", day.isToday ? "border-edge bg-brand-soft" : "border-transparent bg-muted")}
                            >
                                <div className="flex w-11 shrink-0 flex-col items-center pt-0.5">
                                    <span className="text-xs font-semibold text-muted-foreground">{weekdayLabels[day.weekday]}</span>
                                    <span className={cn("font-heading text-xl font-bold", day.isToday && "text-brand-ink")}>{day.dayNumber}</span>
                                </div>
                                <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
                                    {day.sessions.length === 0 ? (
                                        <span className="text-sm text-subtle-foreground">Rest day</span>
                                    ) : (
                                        day.sessions.map((s) => <SessionChip key={s.key} session={s} />)
                                    )}
                                </div>
                            </li>
                        ))}
                    </ol>

                    {/* Wide screens: the 7-column week */}
                    <ol className="hidden grid-cols-7 gap-2.5 xl:grid">
                        {week.days.map((day) => (
                            <li
                                key={day.date}
                                aria-current={day.isToday ? "date" : undefined}
                                className={cn("flex min-h-42.5 min-w-0 flex-col gap-2 rounded-2xl border-2 p-2.5", day.isToday ? "border-edge bg-brand-soft" : "border-transparent bg-muted")}
                            >
                                <div className="flex items-baseline justify-between">
                                    <span className="text-[13px] font-semibold text-muted-foreground">{weekdayLabels[day.weekday]}</span>
                                    <span className={cn("font-heading text-xl font-bold", day.isToday && "text-brand-ink")}>{day.dayNumber}</span>
                                </div>
                                {day.sessions.map((s) => (
                                    <SessionChip key={s.key} session={s} />
                                ))}
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </section>
    )
}

// One plan-coloured session; links to its section unless that section is still locked.
// To do: solid plan colour. Done: the plan's tint with a mint check stamp (finished work is
// celebrated, never crossed out).
function SessionChip({ session: s }: { session: DashboardSession }) {
    const c = PLAN_COLOR_STYLES[s.color]
    const chip = cn(
        "relative block rounded-xl border-2 border-edge px-2.5 py-2 text-[13px] leading-snug",
        s.done ? cn(c.soft, c.ink) : cn(c.solid, c.fg)
    )
    const body = (
        <>
            <span className="block pr-5 font-semibold wrap-break-word">{s.sectionTitle}</span>
            <span className="block text-xs opacity-85">
                {stepNames[s.step]} · {formatMinutes(s.minutes)}
            </span>
            {s.done && (
                <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full border-2 border-edge bg-mint text-on-bright">
                    <Check className="size-3" strokeWidth={3.5} aria-hidden="true" />
                    <span className="sr-only">(done)</span>
                </span>
            )}
        </>
    )
    return s.href ? (
        <Link
            href={s.href}
            className={cn(chip, "transition-transform duration-150 ease-out hover:-translate-y-0.5 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring")}
            title={s.planName}
        >
            {body}
        </Link>
    ) : (
        <div className={cn(chip, "opacity-60")} title={`${s.planName} (locked)`}>
            {body}
        </div>
    )
}

export default WeekCalendar
