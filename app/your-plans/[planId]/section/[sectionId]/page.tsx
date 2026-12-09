import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowRight, Lock } from "lucide-react"
import { lessonHref } from "@/lib/helpers"
import { formatMinutes } from "@/lib/dates"
import { cn } from "cn"
import { Breadcrumbs, card, eyebrow, focusRing, pageTitle, primaryButton } from "@/components/plans/bits"
import { PLAN_COLOR_STYLES } from "@/lib/plan-colors"
import LessonFlow from "@/components/lesson/LessonFlow"
import { getPlanSummary } from "@/lib/server/plans"
import { getSection } from "@/lib/server/sections"
import { PreparingLesson } from "@/components/lesson/PreparingLesson"

export default async function SectionPage(props: PageProps<"/your-plans/[planId]/section/[sectionId]">) {
    const { planId, sectionId } = await props.params
    const number = Number(sectionId)
    if (!Number.isInteger(number)) notFound()

    const [plan, content] = await Promise.all([getPlanSummary(planId), getSection(planId, number)])
    const section = plan?.sections.find((s) => s.number === number)
    if (!plan || !section) notFound()

    const prev = plan.sections.find((s) => s.number === section.number - 1)
    const next = plan.sections.find((s) => s.number === section.number + 1)
    const current = plan.sections.find((s) => s.status === "current")
    const c = PLAN_COLOR_STYLES[plan.color]

    return (
        <main className="page flex flex-col gap-6 py-6 sm:py-8 lg:py-10">
            <header className="flex flex-col gap-4">
                <Breadcrumbs
                    items={[
                        { label: "Your plans", href: "/your-plans" },
                        { label: plan.name, href: `/your-plans/${plan.id}` },
                        { label: `Section ${section.number}` },
                    ]}
                />

                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="flex min-w-0 flex-col gap-3">
                        <span className="inline-flex flex-wrap items-center gap-2">
                            <span className={cn("inline-flex h-7 items-center rounded-full border-2 border-edge px-2.5 text-xs font-bold", c.solid, c.fg)}>
                                Section {section.number} of {plan.sections.length}
                            </span>
                            <span className={eyebrow}>About {formatMinutes(section.minutes)}</span>
                        </span>
                        <h1 className={pageTitle}>{section.title}</h1>
                    </div>

                    {/* Every section in the plan; reachable ones are links */}
                    <ol className="flex max-w-full flex-wrap gap-1" aria-label="Sections in this plan">
                        {plan.sections.map((s) => {
                            // This section: the plan's colour. Done: mint. Ahead: outlined or dashed.
                            const tone =
                                s.number === section.number
                                    ? cn("border-edge", c.solid)
                                    : s.status === "done"
                                      ? "border-edge bg-mint"
                                      : s.status === "current"
                                        ? "border-edge bg-card"
                                        : "border-dashed border-border-strong"
                            const label = `Section ${s.number}: ${s.title}${s.status === "locked" ? " (locked)" : ""}`
                            return (
                                <li key={s.number}>
                                    {s.status === "locked" ? (
                                        <span className={cn("block h-3.5 w-6 rounded-full border-2 sm:w-8", tone)} title={label} />
                                    ) : (
                                        <Link
                                            href={lessonHref(plan.id, s.number)}
                                            aria-label={label}
                                            aria-current={s.number === section.number ? "page" : undefined}
                                            className={cn("block h-3.5 w-6 rounded-full border-2 transition-transform duration-150 ease-out hover:-translate-y-0.5 sm:w-8", tone, focusRing)}
                                        />
                                    )}
                                </li>
                            )
                        })}
                    </ol>
                </div>
            </header>

            {section.status === "locked" || !content ? (
                <section className={cn(card, "flex flex-col items-start gap-4 border-dashed border-border-strong p-5 sm:p-8")}>
                    <span className="flex size-14 items-center justify-center rounded-2xl border-2 border-edge bg-muted text-muted-foreground">
                        <Lock className="size-5" aria-hidden="true" />
                    </span>
                    <div className="flex flex-col gap-1.5">
                        <h2 className="font-heading text-2xl font-bold">This section is locked</h2>
                        <p className="max-w-xl text-[15px] text-muted-foreground">
                            Finish section {section.number - 1}
                            {prev ? `: ${prev.title}` : ""}
                            {plan.rules.masteryCheck ? " and pass its mastery check" : ""} to unlock it. Here&apos;s what it
                            will cover:
                        </p>
                    </div>
                    <ul className="flex list-disc flex-col gap-1 pl-5 text-[15px] marker:text-subtle-foreground">
                        {section.objectives.map((o) => (
                            <li key={o}>{o}</li>
                        ))}
                    </ul>
                    {current && (
                        <Link href={lessonHref(plan.id, current.number)} className={cn(primaryButton, "h-auto min-h-11 py-2.5 whitespace-normal")}>
                            Go to section {current.number}: {current.title}
                            <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                    )}
                </section>
            ) : content.contentStatus !== "ready" ? (
                <PreparingLesson
                    sectionId={content.id}
                    status={content.contentStatus}
                    error={content.contentError}
                />
            ) : (
                <LessonFlow
                    key={`${plan.id}-${section.number}-${content.currentStep ?? "done"}`}
                    section={content}
                    allowSkipping={plan.rules.allowSkipping}
                    masteryCheck={plan.rules.masteryCheck}
                    planHref={`/your-plans/${plan.id}`}
                />
            )}

            <nav aria-label="Section navigation" className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-between">
                {prev && prev.status !== "locked" ? (
                    <Link href={lessonHref(plan.id, prev.number)} className={navLink}>
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        {prev.number}. {prev.title}
                    </Link>
                ) : prev ? (
                    <span className={navLocked}>
                        <Lock className="size-4" aria-hidden="true" />
                        {prev.number}. {prev.title}
                    </span>
                ) : (
                    <span />
                )}
                {next &&
                    (next.status === "locked" ? (
                        <span className={navLocked}>
                            <Lock className="size-4" aria-hidden="true" />
                            {next.number}. {next.title}
                        </span>
                    ) : (
                        <Link href={lessonHref(plan.id, next.number)} className={cn(navLink, "justify-end self-end text-right sm:self-auto")}>
                            {next.number}. {next.title}
                            <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                    ))}
            </nav>
        </main>
    )
}

const navLink =
    "inline-flex min-h-11 max-w-full items-center gap-2 rounded-2xl border-2 border-edge bg-card px-4 py-2 text-sm font-semibold transition-transform duration-150 ease-out hover:-translate-y-0.5 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const navLocked = "inline-flex min-h-11 max-w-full items-center gap-2 rounded-2xl border-2 border-dashed border-border-strong px-4 py-2 text-sm text-muted-foreground"
