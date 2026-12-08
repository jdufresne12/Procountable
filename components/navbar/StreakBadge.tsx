import { Flame } from "lucide-react"
import { cn } from "cn"

type Props = { count: number; doneToday: boolean }

// Encouraging, never guilt-tripping: no streak yet is an invitation, and a streak that still
// needs today just looks a little quieter. It lights up once today counts.
export default function StreakBadge({ count, doneToday }: Props) {
    const lit = count > 0 && doneToday
    const label =
        count === 0
            ? "No streak yet. Finish a step to start one."
            : `${count}-day streak${doneToday ? ", today counts" : ". Finish a step today to keep it going."}`

    return (
        <span
            title={label}
            className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-bold whitespace-nowrap tabular-nums",
                lit ? "bg-sun-soft text-sun-ink" : "bg-foreground/[0.05] text-muted-foreground"
            )}
        >
            <Flame
                className={cn("size-4.5", lit ? "fill-coral text-coral" : count > 0 ? "text-coral" : "")}
                aria-hidden="true"
            />
            <span aria-hidden="true">
                {count === 0 ? <span className="hidden font-semibold sm:inline">Start a streak</span> : count}
            </span>
            <span className="sr-only">{label}</span>
        </span>
    )
}
