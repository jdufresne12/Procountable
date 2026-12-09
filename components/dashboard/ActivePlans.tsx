import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { cn } from "cn"
import { formatDayLabel } from "@/lib/dates"
import { PLAN_COLOR_STYLES } from "@/lib/plan-colors"
import type { DashboardPlan } from "@/lib/server/dashboard"
import { cardBase, cardInteractive, liftGroup } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { buttonVariants } from "@/components/ui/button"

// Each plan is a clickable Punchy card with a header in its own colour and a big percentage.
const ActivePlans = ({ plans }: { plans: DashboardPlan[] }) => {
    if (plans.length === 0) return null

    return (
        <section aria-labelledby="active-plans-heading" className="flex flex-col gap-4">
            <div className="flex items-end justify-between gap-3">
                <h2 id="active-plans-heading" className="font-heading text-2xl font-bold tracking-tight">
                    Your plans
                </h2>
                <Link href="/your-plans" className={cn(buttonVariants({ variant: "link" }), "text-sm")}>
                    See all
                </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {plans.map((plan) => {
                    const c = PLAN_COLOR_STYLES[plan.color]
                    return (
                        // The still wrapper takes the hover, so the card can lift without flickering
                        <div key={plan.id} className={cn(liftGroup, "flex")}>
                        <Link
                            href={plan.href}
                            className={cn(
                                cardBase,
                                cardInteractive,
                                "flex flex-1 flex-col overflow-hidden outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                            )}
                        >
                            <div className={cn("flex items-center justify-between gap-3 border-b-2 border-edge px-5 py-3.5", c.solid, c.fg)}>
                                <h3 className="truncate font-heading text-lg font-bold">{plan.name}</h3>
                                <ArrowRight className="size-5 shrink-0" aria-hidden="true" />
                            </div>
                            <div className="flex flex-1 flex-col gap-4 p-5">
                                <span className={cn("font-heading text-5xl leading-none font-bold tracking-tighter tabular-nums", c.ink)}>
                                    {plan.percent}%
                                </span>
                                <Progress value={plan.percent} label={`${plan.name} progress`} fillClassName={c.solid} />
                                <p className="text-sm text-muted-foreground">
                                    {plan.current ? `Section ${plan.current.number} of ${plan.total}` : `${plan.total} sections`}
                                    {plan.nextDate && (
                                        <>
                                            {" · "}
                                            <span className="font-semibold text-foreground">Next {formatDayLabel(plan.nextDate)}</span>
                                        </>
                                    )}
                                </p>
                            </div>
                        </Link>
                        </div>
                    )
                })}
            </div>
        </section>
    )
}

export default ActivePlans
