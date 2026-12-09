import Link from "next/link"
import { Check, Coffee, Lock } from "lucide-react"
import { cn } from "cn"
import { formatMinutes } from "@/lib/dates"
import { PLAN_COLOR_STYLES } from "@/lib/plan-colors"
import { stepNames, type DashboardSession } from "@/lib/server/dashboard"
import { buttonVariants } from "@/components/ui/button"
import { cardBase } from "@/components/ui/card"

// A reading surface, so it stays flat (outlined, no hard shadow). Only the Start buttons punch.
const TodayList = ({ sessions }: { sessions: DashboardSession[] }) => {
    const left = sessions.filter((s) => !s.done).reduce((sum, s) => sum + s.minutes, 0)
    const allDone = sessions.length > 0 && left === 0

    return (
        <section aria-labelledby="today-heading" className={cn(cardBase, "flex min-w-0 flex-col gap-4 p-5 sm:p-6")}>
            <div className="flex items-center justify-between gap-3">
                <h2 id="today-heading" className="font-heading text-xl font-bold tracking-tight">
                    Today
                </h2>
                {sessions.length > 0 &&
                    (allDone ? (
                        <span className="inline-flex h-7 animate-pop-in items-center gap-1 rounded-full border-2 border-edge bg-mint px-2.5 text-xs font-bold text-on-bright">
                            <Check className="size-3.5" strokeWidth={3} aria-hidden="true" /> All done
                        </span>
                    ) : (
                        <span className="text-sm font-semibold text-muted-foreground">{formatMinutes(left)} left</span>
                    ))}
            </div>

            {sessions.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl bg-muted px-4 py-8 text-center">
                    <Coffee className="size-6 text-muted-foreground" aria-hidden="true" />
                    <p className="font-semibold">Nothing scheduled today</p>
                    <p className="text-sm text-muted-foreground">Get ahead if you feel like it, or enjoy the rest.</p>
                </div>
            ) : (
                // Beside Up next (xl), it scrolls in its own box so a busy day doesn't stretch the card.
                // Stacked on smaller screens it just flows: a scroll area inside a scrolling page is fiddly on touch.
                <ul aria-label="Today's sessions" className="flex flex-col gap-2 xl:-mr-2 xl:max-h-96 xl:overflow-y-auto xl:pr-2">
                    {sessions.map((s) => {
                        const c = PLAN_COLOR_STYLES[s.color]
                        return (
                            <li key={s.key} className="flex items-center gap-3 rounded-2xl bg-muted p-3">
                                <span className={cn("w-2.5 self-stretch rounded-full border-2 border-edge", c.solid)} aria-hidden="true" />
                                <div className="flex min-w-0 flex-1 flex-col">
                                    <span className="truncate text-xs font-semibold text-muted-foreground">{s.planName}</span>
                                    <span className={cn("truncate font-bold", s.done && "text-muted-foreground")}>{s.sectionTitle}</span>
                                    <span className="text-xs text-muted-foreground">
                                        {stepNames[s.step]} · {formatMinutes(s.minutes)}
                                    </span>
                                </div>
                                {s.done ? (
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-edge bg-mint text-on-bright">
                                        <Check className="size-4.5" strokeWidth={3} aria-hidden="true" />
                                        <span className="sr-only">Done</span>
                                    </span>
                                ) : s.href ? (
                                    <Link href={s.href} className={buttonVariants({ variant: "secondary", size: "sm" })}>
                                        Start
                                    </Link>
                                ) : (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground" title="Finish the earlier sections first">
                                        <Lock className="size-3.5" aria-hidden="true" />
                                        Locked
                                    </span>
                                )}
                            </li>
                        )
                    })}
                </ul>
            )}
        </section>
    )
}

export default TodayList
