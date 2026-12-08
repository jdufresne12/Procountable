import Link from "next/link"
import { ArrowRight, Check, Lock, Sparkles } from "lucide-react"
import { formatDayLabel, formatMinutes } from "@/lib/dates"
import type { DashboardUpNext } from "@/lib/server/dashboard"
import RefreshWhilePreparing from "./RefreshWhilePreparing"

const stepTitles: Record<LessonStep, string> = { learn: "Learn", practice: "Practice", check: "Mastery check" }

const UpNextCard = ({ upNext }: { upNext: DashboardUpNext }) => {
    const { section } = upNext
    const preparing = section.contentStatus !== "ready"
    const when = upNext.todayMinutes
        ? `${formatMinutes(upNext.todayMinutes)} scheduled today`
        : upNext.nextDate
            ? `Next session ${formatDayLabel(upNext.nextDate)}`
            : "Nothing scheduled: keep going when you're ready"

    return (
        <article className="flex min-w-0 flex-col gap-5 rounded-3xl bg-brand p-5 text-white sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[13px] font-bold uppercase tracking-[0.08em] text-white/95 sm:text-[15px]">Up next</span>
                <span className="rounded-full bg-sun px-3 py-1.5 text-[13px] font-bold text-slate-950">{when}</span>
            </div>

            <div className="flex flex-col gap-1.5">
                <p className="text-[13px] font-semibold text-white/95">
                    {upNext.planName} · Section {section.number} of {upNext.total}
                </p>
                <h3 className="font-heading text-2xl font-bold tracking-tight wrap-break-word sm:text-[34px] sm:leading-tight">{section.title}</h3>
            </div>

            <ol className={`grid gap-1.5 sm:gap-2 ${upNext.steps.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
                {upNext.steps.map((step, i) => (
                    <li
                        key={step.step}
                        className={`flex min-w-0 items-center gap-2 rounded-2xl p-2.5 text-xs font-semibold sm:gap-2.5 sm:p-3 sm:text-sm ${step.state === "current" ? "bg-white text-slate-950" : "bg-brand-deep text-white/90"}`}
                    >
                        {step.state === "done" && (
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-sun text-slate-950">
                                <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                            </span>
                        )}
                        {step.state === "current" && (
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs text-white">{i + 1}</span>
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
            {preparing && section.contentStatus !== "failed" && <RefreshWhilePreparing />}

            {preparing && (
                <p className="inline-flex items-center gap-2 self-start rounded-xl bg-brand-deep px-3 py-2 text-sm text-white/90">
                    <Sparkles className="size-4" aria-hidden="true" />
                    {section.contentStatus === "failed" ? "This lesson failed to generate. Open it to retry." : "Your lesson is being prepared."}
                </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 flex-1 basis-55 flex-col gap-2">
                    <span className="text-[13px] text-white/85">Plan progress · {upNext.percent}%</span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-brand-deep">
                        <div className="h-full rounded-full bg-sun" style={{ width: `${upNext.percent}%` }} />
                    </div>
                </div>
                <Link
                    href={upNext.href}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-sun px-5 sm:w-auto text-[15px] font-bold text-slate-950 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                    Continue
                    <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
                </Link>
            </div>
        </article>
    )
}

export default UpNextCard
