import Link from "next/link"
import { currentUser } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { z } from "zod"
import { Sparkles } from "lucide-react"
import { formatLongDate, getGreeting } from "@/lib/dates"
import { getDashboard } from "@/lib/server/dashboard"
import { card, primaryButton, secondaryButton } from "@/components/plans/bits"
import NeedsAttention from "@/components/dashboard/NeedsAttention"
import UpNextCard from "@/components/dashboard/UpNextCard"
import TodayList from "@/components/dashboard/TodayList"
import WeekCalendar from "@/components/dashboard/WeekCalender"
import ActivePlans from "@/components/dashboard/ActivePlans"

// ?week=-1 / ?week=2: anything else (missing, junk, absurd) falls back to this week
const weekSchema = z.coerce.number().int().min(-52).max(52).catch(0)

export default async function Dashboard(props: PageProps<"/">) {
    const user = await currentUser()
    if (!user) redirect("/sign-in")

    const { week } = await props.searchParams
    const data = await getDashboard(weekSchema.parse(week ?? 0))
    const now = new Date()

    return (
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:py-10">
            <header className="flex flex-col gap-1.5">
                <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
                    {getGreeting(now, data.timeZone)}
                    {user.firstName ? `, ${user.firstName}` : ""}
                </h1>
                <p className="text-[15px] text-slate-500">{formatLongDate(now, data.timeZone)}</p>
            </header>

            {!data.hasPlans ? (
                <section className={`${card} flex flex-col items-start gap-4 p-8`}>
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-brand text-white">
                        <Sparkles className="size-5" aria-hidden="true" />
                    </span>
                    {data.latestDraft ? (
                        <>
                            <div className="flex flex-col gap-1.5">
                                <h2 className="font-heading text-2xl font-bold">Finish your first plan</h2>
                                <p className="max-w-xl text-[15px] text-slate-600">
                                    You started <strong>{data.latestDraft.title}</strong>. {data.latestDraft.stage}.
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-3">
                                <Link href={data.latestDraft.href} className={primaryButton}>
                                    Continue draft
                                </Link>
                                <Link href="/your-plans/new" className={secondaryButton}>
                                    Start a different plan
                                </Link>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="flex flex-col gap-1.5">
                                <h2 className="font-heading text-2xl font-bold">Start your first plan</h2>
                                <p className="max-w-xl text-[15px] text-slate-600">
                                    Tell the AI what you want to learn. It&apos;ll ask a few questions, then build a weekly plan with
                                    lessons and practice.
                                </p>
                            </div>
                            <Link href="/your-plans/new" className={primaryButton}>
                                Create a plan
                            </Link>
                        </>
                    )}
                </section>
            ) : (
                <>
                    <NeedsAttention items={data.attention} />

                    {/* Side by side only when there's room; stacked (Up next first) on phones and tablets */}
                    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                        {data.upNext && <UpNextCard upNext={data.upNext} />}
                        <TodayList sessions={data.todaySessions} />
                    </div>

                    <WeekCalendar week={data.week} />

                    <ActivePlans plans={data.activePlans} />
                </>
            )}
        </main>
    )
}
