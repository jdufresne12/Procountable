import Link from "next/link"
import { cn } from "cn"
import { Check, Lock } from "lucide-react"
import { planColorClasses } from "@/lib/plan-colors"
import { PlanListItem, type PlanSummary } from "@/lib/server/plans"
import { badgeTones } from "@/lib/helpers"
import { buttonVariants } from "@/components/ui/button"
import { cardBase } from "@/components/ui/card"
import { badgeVariants } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"

// Small presentational pieces shared by the plan, lesson and "your plans" pages.
// The class constants come from components/ui, so there is one button/card/badge system.

export const card = cardBase
export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
export const primaryButton = buttonVariants()
export const darkButton = buttonVariants({ variant: "ink" })
export const secondaryButton = buttonVariants({ variant: "secondary" })
/** Small mono label above a heading ("SECTION 2 OF 4") */
export const eyebrow = "font-mono text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase"
/** A shimmering placeholder block (loading states). Size and shape it with extra classes. */
export const skeleton =
    "block animate-shimmer rounded-full bg-[linear-gradient(90deg,var(--color-muted)_25%,var(--color-border)_50%,var(--color-muted)_75%)] bg-[length:200%_100%]"
/** Every page's h1. Wide pages add lg:text-display for the full display size. */
export const pageTitle = "font-heading text-[2.25rem] leading-[1.05] font-bold tracking-tight wrap-break-word sm:text-display-sm"

export function PlanSwatch({ color, className = "size-3" }: { color: PlanColor; className?: string }) {
    return <span className={`shrink-0 rounded-full ${planColorClasses[color].solid} ${className}`} aria-hidden="true" />
}

export function PlanStatusBadge({ lifecycle, schedule, daysBehind }: PlanSummary | PlanListItem) {
    const tone = lifecycle === "active" ? badgeTones[schedule] : badgeTones[lifecycle]

    let statusLabel
    if (lifecycle === "active") {
        statusLabel = (daysBehind > 0) ? `${daysBehind ?? 1} day${daysBehind === 1 ? "" : "s"} behind` : "On track"
    } else {
        statusLabel = lifecycle === "paused" ? "Paused" : "Completed"
    }

    return (
        <span className={cn(badgeVariants(), tone)}>{statusLabel}</span>
    )
}

export function ProgressBar({ value, color, className }: { value: number; color: PlanColor; className?: string }) {
    return <Progress value={value} label="Plan progress" className={className} fillClassName={planColorClasses[color].bar} />
}

/** Check / ring / lock mark for a section */
export function SectionMark({ status, size = "md" }: { status: StepState; size?: "md" | "lg" }) {
    const box = size === "lg" ? "size-9" : "size-6"
    if (status === "done")
        return (
            <span className={`flex ${box} shrink-0 items-center justify-center rounded-full border-2 border-edge bg-mint text-on-bright`}>
                <Check className={size === "lg" ? "size-4.5" : "size-3.5"} strokeWidth={3} aria-hidden="true" />
                <span className="sr-only">Done</span>
            </span>
        )
    if (status === "current")
        return (
            <span className={`flex ${box} shrink-0 items-center justify-center rounded-full border-2 border-edge bg-primary`}>
                <span className="size-2.5 rounded-full bg-primary-foreground" aria-hidden="true" />
                <span className="sr-only">In progress</span>
            </span>
        )
    return (
        <span className={`flex ${box} shrink-0 items-center justify-center rounded-full border-2 border-dashed border-border-strong bg-background text-subtle-foreground`}>
            <Lock className={size === "lg" ? "size-4" : "size-3.5"} aria-hidden="true" />
            <span className="sr-only">Locked</span>
        </span>
    )
}

const outcomeTones: Record<MasteryOutcome, { label: string; className: string }> = {
    pass: { label: "Passed", className: "bg-mint-soft text-mint-ink" },
    "pass-with-gaps": { label: "Passed with gaps", className: "bg-sun-soft text-sun-ink" },
    retry: { label: "Retry", className: "bg-coral-soft text-coral-ink" },
}

export function OutcomeBadge({ outcome }: { outcome: MasteryOutcome }) {
    const { label, className } = outcomeTones[outcome]
    return <span className={cn(badgeVariants(), className)}>{label}</span>
}

const levelTones: Record<MasteryLevel, { label: string; className: string }> = {
    strong: { label: "Strong", className: "bg-mint-soft text-mint-ink" },
    solid: { label: "Solid", className: "bg-brand-soft text-brand-ink" },
    gap: { label: "Gap", className: "bg-coral-soft text-coral-ink" },
}

export function LevelBadge({ level }: { level: MasteryLevel }) {
    const { label, className } = levelTones[level]
    return <span className={cn(badgeVariants(), className)}>{label}</span>
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
    return (
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-1.5">
                {items.map((item, i) => (
                    <li key={item.label} className="flex items-center gap-1.5">
                        {i > 0 && <span aria-hidden="true" className="text-border-strong">/</span>}
                        {item.href ? (
                            <Link href={item.href} className="rounded-sm font-semibold text-brand-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                                {item.label}
                            </Link>
                        ) : (
                            <span aria-current="page">{item.label}</span>
                        )}
                    </li>
                ))}
            </ol>
        </nav>
    )
}
