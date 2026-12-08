import Link from "next/link"
import { Check, Lock } from "lucide-react"
import { formatMinutes } from "@/lib/dates"
import { planColorClasses } from "@/lib/plan-colors"
import { stepNames, type DashboardSession } from "@/lib/server/dashboard"

const TodayList = ({ sessions }: { sessions: DashboardSession[] }) => {
    const left = sessions.filter((s) => !s.done).reduce((sum, s) => sum + s.minutes, 0)

    return (
        <section aria-labelledby="today-heading" className="flex min-w-0 flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
                <h2 id="today-heading" className="text-[13px] font-bold tracking-[0.08em] text-slate-500 uppercase">
                    Today
                </h2>
                {sessions.length > 0 && (
                    <span className="text-[13px] text-slate-500">{left ? `${formatMinutes(left)} left` : "All done"}</span>
                )}
            </div>

            {sessions.length === 0 ? (
                <p className="rounded-2xl border-2 border-dashed border-slate-300 p-5 text-[15px] text-slate-600">
                    Nothing scheduled today. A good day to get ahead, or rest.
                </p>
            ) : (
                // Beside Up next (xl), it scrolls in its own box so a busy day doesn't stretch the card.
                // Stacked on smaller screens it just flows: a scroll area inside a scrolling page is fiddly on touch.
                <ul aria-label="Today's sessions" className="flex flex-col gap-3 xl:-mr-2 xl:max-h-96 xl:overflow-y-auto xl:pr-2">
                    {sessions.map((s) => (
                        <li key={s.key} className={`flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 sm:gap-3.5 sm:p-4 ${s.done ? "opacity-70" : ""}`}>
                            <span className={`w-2 self-stretch rounded-md ${planColorClasses[s.color].swatch}`} aria-hidden="true" />
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                <span className="truncate text-[13px] text-slate-500">{s.planName}</span>
                                <span className={`truncate text-base font-bold ${s.done ? "line-through" : ""}`}>{s.sectionTitle}</span>
                                <span className="text-[13px] text-slate-500">
                                    {stepNames[s.step]} · {formatMinutes(s.minutes)}
                                </span>
                            </div>
                            {s.done ? (
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-mint-soft text-mint-ink">
                                    <Check className="size-4" strokeWidth={3} aria-hidden="true" />
                                    <span className="sr-only">Done</span>
                                </span>
                            ) : s.href ? (
                                <Link
                                    href={s.href}
                                    className="inline-flex h-11 items-center rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                                >
                                    Start
                                </Link>
                            ) : (
                                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500" title="Finish the earlier sections first">
                                    <Lock className="size-3.5" aria-hidden="true" />
                                    Locked
                                </span>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}

export default TodayList
