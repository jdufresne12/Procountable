"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, BookOpen, Check, ExternalLink, FileText, Lock, PlayCircle, Send, Sparkles, Target } from "lucide-react"
import type { SectionContent } from "@/lib/server/sections"
import { card, focusRing, primaryButton, secondaryButton } from "@/components/plans/bits"
import { finishCheck, finishLearn, finishPractice, skipSection } from "@/app/your-plans/[planId]/section/actions"
import { useAction } from "./useAction"
import LessonContent from "./LessonContent"
import Quiz from "./Quiz"

type Props = {
    section: SectionContent
    allowSkipping: boolean
    masteryCheck: boolean
    planHref: string
}

const allSteps: { id: LessonStep; label: string }[] = [
    { id: "learn", label: "Learn" },
    { id: "practice", label: "Practice" },
    { id: "check", label: "Mastery check" },
]

const stepOrder: Record<LessonStep, number> = { learn: 0, practice: 1, check: 2 }

const resourceIcons = { video: PlayCircle, article: FileText, docs: BookOpen, practice: Target }

const LessonFlow = ({ section, allowSkipping, masteryCheck, planHref }: Props) => {
    const isDone = section.status === "done"
    const isCurrent = section.status === "current"
    const { run, pending, error } = useAction()

    // Plans without a mastery check only have Learn and Practice
    const steps = masteryCheck ? allSteps : allSteps.slice(0, 2)

    // How far the user really is, from the database. A done section is past every step.
    const reached = isDone ? steps.length : stepOrder[section.currentStep ?? "learn"]

    // Which tab is open. Starts on the server's step; the page remounts this component when that step changes.
    const [step, setStep] = useState<LessonStep>(isDone ? "learn" : (section.currentStep ?? "learn"))

    const isStepLocked = (id: LessonStep) => stepOrder[id] > reached
    const stepState = (id: LessonStep): StepState => {
        if (id === step) return "current"
        return stepOrder[id] < reached ? "done" : "locked"
    }

    // On the current section, finishing a step saves progress on the server, and the page re-renders on the next step.
    // On a done section (review), it just switches tabs.
    const finishLearnStep = () => {
        if (isCurrent && section.currentStep === "learn") run(() => finishLearn(section.id))
        else setStep("practice")
    }
    const finishPracticeStep =
        isCurrent && section.currentStep === "practice"
            ? () => run(() => finishPractice(section.id))
            : masteryCheck
                ? () => setStep("check")
                : undefined

    return (
        <div className="flex flex-col gap-5">
            {/* Step tabs */}
            <div role="tablist" aria-label="Section steps" className={`grid gap-1.5 sm:gap-2.5 ${steps.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
                {steps.map((s, i) => {
                    const state = stepState(s.id)
                    const locked = isStepLocked(s.id)
                    const sub =
                        s.id === "learn"
                            ? `About ${Math.round(section.minutes / 2)} min`
                            : s.id === "practice"
                                ? locked
                                    ? "Unlocks after the lesson"
                                    : `${section.quiz.length} questions`
                                : locked
                                    ? "Unlocks after practice"
                                    : isDone
                                        ? "Completed"
                                        : "About 10 min"
                    return (
                        <button
                            key={s.id}
                            type="button"
                            role="tab"
                            aria-selected={s.id === step}
                            disabled={locked}
                            onClick={() => setStep(s.id)}
                            className={`flex min-h-12 min-w-0 items-center gap-2 rounded-2xl border-2 px-2.5 py-2 text-left transition-colors sm:min-h-16 sm:gap-3 sm:px-4 sm:py-3 disabled:cursor-not-allowed ${focusRing} ${s.id === step
                                ? "border-brand bg-brand text-white"
                                : locked
                                    ? "border-dashed border-slate-300 text-slate-500"
                                    : "border-slate-200 bg-white text-slate-900 hover:border-brand/40"
                                }`}
                        >
                            <span
                                className={`flex size-7 shrink-0 items-center justify-center rounded-full font-heading text-sm font-bold sm:size-8 ${s.id === step
                                    ? "bg-white text-slate-950"
                                    : state === "done"
                                        ? "bg-sun text-slate-950"
                                        : "bg-slate-100 text-slate-600"
                                    }`}
                            >
                                {locked ? <Lock className="size-3.5" aria-hidden="true" /> : state === "done" ? <Check className="size-4" strokeWidth={3} aria-hidden="true" /> : i + 1}
                            </span>
                            <span className="flex min-w-0 flex-col">
                                {/* Phones: a short label and no subtitle, so three tabs fit side by side */}
                                <span className="truncate text-sm font-bold sm:text-[15px]">
                                    {s.id === "check" ? (
                                        <>
                                            <span className="sm:hidden">Check</span>
                                            <span className="hidden sm:inline">{s.label}</span>
                                        </>
                                    ) : (
                                        s.label
                                    )}
                                </span>
                                <span className={`hidden truncate text-xs sm:block ${s.id === step ? "text-white/85" : "text-slate-500"}`}>{sub}</span>
                            </span>
                        </button>
                    )
                })}
            </div>

            <div className={`grid grid-cols-1 items-start gap-6 ${step === "learn" ? "lg:grid-cols-[minmax(0,1fr)_340px]" : ""}`}>
                {/* Main panel */}
                <div role="tabpanel" className={`min-w-0 p-4 sm:p-9 ${step === "check" ? "rounded-3xl border-2 border-brand bg-white" : card}`}>
                    {step === "learn" && (
                        <div className="flex flex-col gap-8">
                            <LessonContent section={section} />
                            <div className="flex justify-end">
                                <button type="button" disabled={pending} onClick={finishLearnStep} className={`${primaryButton} w-full sm:w-auto`}>
                                    {pending ? "Saving…" : "Go to practice"}
                                    <ArrowRight className="size-4" aria-hidden="true" />
                                </button>
                            </div>
                        </div>
                    )}

                    {step === "practice" &&
                        (section.quiz.length ? (
                            <Quiz
                                sectionId={section.id}
                                questions={section.quiz}
                                onFinish={finishPracticeStep}
                                finishing={pending}
                                finishLabel={masteryCheck ? "Go to mastery check" : "Complete section"}
                            />
                        ) : (
                            <p className="text-[15px] text-slate-600">This section has no practice questions.</p>
                        ))}

                    {step === "check" && (
                        <div className="flex flex-col gap-5">
                            <div className="flex flex-col gap-1.5">
                                <span className="text-[13px] font-bold tracking-[0.08em] text-brand-ink uppercase">Mastery check</span>
                                <h2 className="font-heading text-2xl font-bold wrap-break-word sm:text-3xl">{section.title}</h2>
                                <p className="text-[15px] text-slate-600">Make sure you can do each of these before moving on:</p>
                            </div>
                            <ul className="grid gap-2.5 sm:grid-cols-2">
                                {section.objectives.map((o) => (
                                    <li key={o} className="rounded-2xl bg-slate-50 p-3.5 text-sm font-semibold">
                                        {o}
                                    </li>
                                ))}
                            </ul>

                            {isDone ? (
                                <div className="flex flex-wrap items-center gap-3">
                                    <p className="rounded-2xl bg-mint-soft p-4 text-[15px] font-semibold text-mint-ink">You completed this section.</p>
                                    <Link href={planHref} className={secondaryButton}>
                                        Back to plan
                                    </Link>
                                </div>
                            ) : (
                                <>
                                    {/* Placeholder until the mastery interview (v2) replaces it */}
                                    <p className="rounded-2xl bg-brand-soft p-3.5 text-sm text-brand-ink">
                                        Mastery interviews aren&apos;t connected yet. For now, complete the section when you&apos;re
                                        confident with every goal above.
                                    </p>
                                    <button type="button" disabled={pending} onClick={() => run(() => finishCheck(section.id))} className={`${primaryButton} w-full sm:w-auto sm:self-start`}>
                                        {pending ? "Saving…" : "Complete section"}
                                    </button>
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* Side column (Learn step only) */}
                {step === "learn" && (
                    <aside className="flex flex-col gap-5">
                        {section.resources.length > 0 ? (
                            <section aria-labelledby="resources-heading" className={`${card} flex flex-col gap-3 p-5`}>
                                <h2 id="resources-heading" className="font-heading text-lg font-bold">
                                    Resources
                                </h2>
                                <ul className="flex flex-col gap-2">
                                    {section.resources.map((r) => {
                                        const Icon = resourceIcons[r.kind]
                                        return (
                                            <li key={r.url}>
                                                <a
                                                    href={r.url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className={`flex items-center gap-3 rounded-2xl bg-slate-50 p-3 transition-colors hover:bg-slate-100 ${focusRing}`}
                                                >
                                                    <Icon className="size-5 shrink-0 text-brand-ink" aria-hidden="true" />
                                                    <span className="flex min-w-0 flex-1 flex-col">
                                                        <span className="truncate text-sm font-semibold">{r.title}</span>
                                                        <span className="text-xs text-slate-500">{r.meta}</span>
                                                    </span>
                                                    <ExternalLink className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                                                    <span className="sr-only">(opens in a new tab)</span>
                                                </a>
                                            </li>
                                        )
                                    })}
                                </ul>
                            </section>
                        ) : (
                            <section className="rounded-3xl border border-dashed border-slate-300 p-5">
                                <p className="mt-1 text-sm text-slate-600">No resources for this lesson</p>
                            </section>
                        )}

                        <section aria-labelledby="tutor-heading" className={`${card} flex flex-col gap-3.5 p-5`}>
                            <div className="flex items-center gap-3">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                                    <Sparkles className="size-4.5" aria-hidden="true" />
                                </span>
                                <div>
                                    <h2 id="tutor-heading" className="font-heading text-lg font-bold">
                                        Section tutor
                                    </h2>
                                    <p className="text-xs text-slate-500">Knows this lesson and your quiz misses</p>
                                </div>
                            </div>
                            <p className="rounded-2xl rounded-tl-sm bg-slate-100 p-3 text-sm leading-relaxed">
                                Stuck on something in {section.title}? Ask me to explain it another way or give you an extra example.
                            </p>
                            <form onSubmit={(e) => e.preventDefault()} className="flex gap-2 rounded-2xl border-2 border-slate-200 p-1.5">
                                <label htmlFor="tutor-input" className="sr-only">
                                    Ask the tutor
                                </label>
                                <input
                                    id="tutor-input"
                                    type="text"
                                    placeholder="Ask about this section…"
                                    className="min-w-0 flex-1 bg-transparent px-2 text-sm outline-none"
                                />
                                <button
                                    type="submit"
                                    aria-label="Send"
                                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white ${focusRing}`}
                                >
                                    <Send className="size-4" aria-hidden="true" />
                                </button>
                            </form>
                        </section>
                    </aside>
                )}
            </div>

            {/* Errors from any action: a failed quiz score, a skip that isn't allowed, etc. */}
            {error && (
                <p role="alert" className="rounded-2xl bg-coral-soft p-4 text-[15px] text-coral-ink">
                    {error}
                </p>
            )}

            {/* Skip: only on the current section, only when the plan allows it */}
            {isCurrent && allowSkipping && (
                <details className="w-full text-sm text-slate-500 sm:w-auto sm:self-start">
                    <summary className="cursor-pointer underline-offset-2 hover:underline">Skip this section (logged on your plan)</summary>
                    <form action={(form) => run(() => skipSection(section.id, form.get("reason")))} className="mt-3 flex flex-wrap gap-2">
                        <label htmlFor="skip-reason" className="sr-only">
                            Why are you skipping?
                        </label>
                        <input
                            id="skip-reason"
                            name="reason"
                            maxLength={300}
                            placeholder="Why skip? (optional)"
                            className="min-w-0 flex-1 rounded-xl border-2 border-slate-200 px-3 py-2 text-sm text-slate-900"
                        />
                        <button type="submit" disabled={pending} className={`${secondaryButton} w-full sm:w-auto`}>
                            Skip section
                        </button>
                    </form>
                </details>
            )}
        </div>
    )
}

export default LessonFlow
