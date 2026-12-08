import Link from "next/link"
import { Check, ChevronLeft, ChevronRight } from "lucide-react"
import { formatMinutes, formatWeekRange } from "@/lib/dates"
import { planColorClasses } from "@/lib/plan-colors"
import { stepNames, type DashboardSession, type DashboardWeek } from "@/lib/server/dashboard"

const weekdayLabels: Record<string, string> = { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" }

const navButton =
    "flex h-11 items-center justify-center rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"

// Week navigation is plain links (?week=-1 / ?week=1), so this stays a server component
const weekHref = (offset: number) => (offset === 0 ? "/" : `/?week=${offset}`)

// preview: sample sessions on the empty dashboard, faded behind a note, with no navigation
const WeekCalendar = ({ week, preview = false }: { week: DashboardWeek; preview?: boolean }) => {
    const { planned, done } = week.minutes
    const percent = planned ? Math.round((done / planned) * 100) : 0

    return (
        <section aria-labelledby="week-heading" className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-4 sm:gap-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                    <h2 id="week-heading" className="font-heading text-[22px] font-bold">
                        {formatWeekRange(week.monday)}
                    </h2>
                    {!preview && (
                        <div className="flex gap-1.5">
                            <Link href={weekHref(week.offset - 1)} aria-label="Previous week" className={navButton} scroll={false}>
                                <ChevronLeft className="size-4.5" aria-hidden="true" />
                            </Link>
                            {week.offset !== 0 && (
                                <Link href="/" className={navButton} scroll={false}>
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
                    <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:min-w-60">
                        <span className="text-[13px] text-slate-600">
                            {formatMinutes(done)} of {formatMinutes(planned)} done this week
                        </span>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                            <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
                        </div>
                    </div>
                )}
            </div>

            {week.legend.length > 1 && (
                <ul className="flex flex-wrap gap-3.5 text-[13px] text-slate-700">
                    {week.legend.map((plan) => (
                        <li key={plan.id} className="inline-flex items-center gap-1.5">
                            <span className={`size-3 rounded ${planColorClasses[plan.color].swatch}`} aria-hidden="true" />
                            {plan.name}
                        </li>
                    ))}
                </ul>
            )}

            <div className="relative">
                {preview && (
                    <p className="absolute inset-x-0 top-1/2 z-10 mx-auto w-fit max-w-[90%] -translate-y-1/2 rounded-2xl bg-slate-950 px-4 py-3 text-center text-sm font-semibold text-white shadow-lg">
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
                                className={`flex gap-3 rounded-2xl border-2 p-3 ${day.isToday ? "border-brand bg-white" : "border-transparent bg-slate-50"}`}
                            >
                                <div className="flex w-11 shrink-0 flex-col items-center pt-0.5">
                                    <span className="text-xs font-semibold text-slate-500">{weekdayLabels[day.weekday]}</span>
                                    <span className={`font-heading text-xl font-bold ${day.isToday ? "text-brand-ink" : "text-slate-950"}`}>{day.dayNumber}</span>
                                </div>
                                <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
                                    {day.sessions.length === 0 ? (
                                        <span className="text-sm text-slate-400">No sessions</span>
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
                                className={`flex min-h-42.5 min-w-0 flex-col gap-2 rounded-2xl border-2 p-3 ${day.isToday ? "border-brand bg-white" : "border-transparent bg-slate-50"}`}
                            >
                                <div className="flex items-baseline justify-between">
                                    <span className="text-[13px] font-semibold text-slate-500">{weekdayLabels[day.weekday]}</span>
                                    <span className={`font-heading text-xl font-bold ${day.isToday ? "text-brand-ink" : "text-slate-950"}`}>{day.dayNumber}</span>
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

// One plan-coloured session; links to its section unless that section is still locked
function SessionChip({ session: s }: { session: DashboardSession }) {
    const chip = `block rounded-lg px-2.5 py-2 text-[13px] leading-snug ${planColorClasses[s.color].chip} ${s.done ? "opacity-60" : ""}`
    const body = (
        <>
            <span className={`block font-semibold wrap-break-word ${s.done ? "line-through" : ""}`}>{s.sectionTitle}</span>
            <span className="flex items-center gap-1 text-xs opacity-80">
                {s.done && <Check className="size-3" strokeWidth={3} aria-hidden="true" />}
                {stepNames[s.step]} · {formatMinutes(s.minutes)}
                {s.done && <span className="sr-only">(done)</span>}
            </span>
        </>
    )
    return s.href ? (
        <Link href={s.href} className={`${chip} hover:brightness-95`} title={s.planName}>
            {body}
        </Link>
    ) : (
        <div className={chip} title={`${s.planName} (locked)`}>
            {body}
        </div>
    )
}

export default WeekCalendar
