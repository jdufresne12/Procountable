import Link from "next/link"
import { currentUser } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { z } from "zod"
import { CalendarCheck, Clock, Sparkles } from "lucide-react"
import { cn } from "cn"
import { formatLongDate, formatMinutes, getGreeting } from "@/lib/dates"
import { getDashboard, type Dashboard as DashboardData } from "@/lib/server/dashboard"
import { card, eyebrow, pageTitle, primaryButton, secondaryButton } from "@/components/plans/bits"
import NeedsAttention from "@/components/dashboard/NeedsAttention"
import UpNextCard from "@/components/dashboard/UpNextCard"
import TodayList from "@/components/dashboard/TodayList"
import WeekCalendar from "@/components/dashboard/WeekCalender"
import ActivePlans from "@/components/dashboard/ActivePlans"
import HowItWorks from "@/components/dashboard/HowItWorks"
import StarterGoals from "@/components/plans/StarterGoals"
import { previewWeek } from "@/lib/dashboard-preview"

// ?week=-1 / ?week=2: anything else (missing, junk, absurd) falls back to this week
const weekSchema = z.coerce.number().int().min(-52).max(52).catch(0)

export default async function Dashboard(props: PageProps<"/">) {
    const user = await currentUser()
    if (!user) redirect("/sign-in")

    const { week } = await props.searchParams
    const data = await getDashboard(weekSchema.parse(week ?? 0))
    const now = new Date()
    const open = data.todaySessions.filter((s) => !s.done)
    const minutesLeft = open.reduce((sum, s) => sum + s.minutes, 0)
    const upNextColor = data.upNext ? (data.activePlans.find((p) => p.id === data.upNext?.planId)?.color ?? "violet") : "violet"

    return (
        <main className="page flex flex-col gap-8 py-6 sm:py-8 lg:gap-10 lg:py-10">
            <header className="flex flex-col gap-3">
                <p className={eyebrow}>
                    {formatLongDate(now, data.timeZone)}
                </p>
                <h1 className={cn(pageTitle, "lg:text-display")}>
                    {getGreeting(now, data.timeZone)}
                    {user.firstName && (
                        <>
                            , <span className="highlight">{user.firstName}</span>
                        </>
                    )}
                </h1>
                {data.hasPlans && (
                    <div className="flex flex-wrap gap-2 pt-1">
                        <span className={sticker}>
                            <CalendarCheck className="size-4 text-brand-ink" aria-hidden="true" />
                            {data.todaySessions.length === 0
                                ? "Rest day"
                                : open.length === 0
                                  ? "All done today"
                                  : `${open.length} session${open.length === 1 ? "" : "s"} today`}
                        </span>
                        {minutesLeft > 0 && (
                            <span className={sticker}>
                                <Clock className="size-4 text-coral-ink" aria-hidden="true" />
                                {formatMinutes(minutesLeft)} to go
                            </span>
                        )}
                    </div>
                )}
            </header>

            {!data.hasPlans ? (
                <EmptyDashboard draft={data.latestDraft} today={data.today} />
            ) : (
                <>
                    <NeedsAttention items={data.attention} />

                    {/* Side by side only when there's room; stacked (Up next first) on phones and tablets */}
                    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                        {data.upNext && <UpNextCard upNext={data.upNext} color={upNextColor} />}
                        <TodayList sessions={data.todaySessions} />
                    </div>

                    <WeekCalendar week={data.week} />

                    <ActivePlans plans={data.activePlans} />
                </>
            )}
        </main>
    )
}

const sticker = "inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-edge bg-card px-3 text-sm font-bold"

// No plans yet: the way in (a draft to finish, or a fresh start), what happens next, and a preview of the calendar
function EmptyDashboard({ draft, today }: { draft: DashboardData["latestDraft"]; today: string }) {
    return (
        <>
            <section className={cn(card, "flex flex-col items-start gap-5 p-5 shadow-hard-lg sm:p-8")}>
                <div className="flex flex-col gap-2">
                    {/* Icon and heading on one row; the description runs full width below */}
                    <div className="flex items-center gap-3">
                        <span className="flex size-11 shrink-0 animate-pop-in items-center justify-center rounded-2xl border-2 border-edge bg-sun text-on-bright sm:size-12">
                            <Sparkles className="size-5" aria-hidden="true" />
                        </span>
                        <h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">{draft ? "Finish your first plan" : "Start your first plan"}</h2>
                    </div>
                    <p className="max-w-xl text-[15px] text-muted-foreground">
                        {draft ? (
                            <>
                                You started <strong>{draft.title}</strong>. {draft.stage}.
                            </>
                        ) : (
                            "Tell the AI what you want to learn. It'll ask a few questions, then build a weekly plan with lessons and practice."
                        )}
                    </p>
                </div>
                {draft ? (
                    <div className="flex flex-wrap gap-3">
                        <Link href={draft.href} className={primaryButton}>
                            Continue draft
                        </Link>
                        <Link href="/your-plans/new" className={secondaryButton}>
                            Start a different plan
                        </Link>
                    </div>
                ) : (
                    <>
                        <Link href="/your-plans/new" className={cn(primaryButton, "h-13 px-6 text-base")}>
                            Create a plan
                        </Link>
                        <StarterGoals heading="Or start from an example" />
                    </>
                )}
            </section>

            <HowItWorks />

            <WeekCalendar week={previewWeek(today)} preview />
        </>
    )
}
