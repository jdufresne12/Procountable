"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, BookOpen, Check, ExternalLink, FileText, Lock, PartyPopper, PlayCircle, Target } from "lucide-react"
import { cn } from "cn"
import type { SectionContent } from "@/lib/server/sections"
import { card, eyebrow, focusRing, primaryButton, secondaryButton } from "@/components/plans/bits"
import { inputClass } from "@/components/ui/input"
import { finishCheck, finishLearn, finishPractice, retryQuiz, skipSection } from "@/app/your-plans/[planId]/section/actions"
import { useAction } from "./useAction"
import LessonContent from "./LessonContent"
import Quiz from "./Quiz"
import SectionTutor from "./SectionTutor"
import MasteryInterview from "./MasteryInterview"
import MasteryResults from "./MasteryResults"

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
const resourceTones = { video: "bg-coral-soft text-coral-ink", article: "bg-brand-soft text-brand-ink", docs: "bg-sun-soft text-sun-ink", practice: "bg-mint-soft text-mint-ink" }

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
            <div role="tablist" aria-label="Section steps" className={cn("grid gap-2 sm:gap-3", steps.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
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
                            className={cn(
                                // Phones: icon above a short label, centred, so three tabs fit. Wider: icon beside label and subtitle.
                                "flex min-h-16 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1.5 py-2 text-center sm:flex-row sm:justify-start sm:gap-3 sm:px-4 sm:py-3 sm:text-left disabled:cursor-not-allowed",
                                "transition-[translate,scale,box-shadow,background-color] duration-150 ease-out",
                                focusRing,
                                s.id === step
                                    ? "border-edge bg-primary text-primary-foreground shadow-hard-sm"
                                    : locked
                                      ? "border-dashed border-border-strong text-muted-foreground"
                                      : "border-edge bg-card text-foreground hover:-translate-y-px hover:bg-muted active:translate-y-px"
                            )}
                        >
                            <span
                                className={cn(
                                    "flex size-7 shrink-0 items-center justify-center rounded-full border-2 font-heading text-sm font-bold sm:size-8",
                                    s.id === step
                                        ? "border-edge bg-card text-foreground"
                                        : state === "done"
                                          ? "border-edge bg-mint text-on-bright"
                                          : "border-border-strong text-muted-foreground"
                                )}
                            >
                                {locked ? <Lock className="size-3.5" aria-hidden="true" /> : state === "done" ? <Check className="size-4" strokeWidth={3} aria-hidden="true" /> : i + 1}
                            </span>
                            <span className="flex max-w-full min-w-0 flex-col">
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
                                <span className={cn("hidden truncate text-xs sm:block", s.id === step ? "opacity-85" : "text-muted-foreground")}>{sub}</span>
                            </span>
                        </button>
                    )
                })}
            </div>

            <div className={cn("grid grid-cols-1 items-start gap-6", step === "learn" && "lg:grid-cols-[minmax(0,1fr)_360px]")}>
                {/* Main panel */}
                <div role="tabpanel" className={cn(card, "min-w-0 p-4 sm:p-9", step !== "learn" && "shadow-hard")}>
                    {step === "learn" && (
                        <div className="flex flex-col gap-8">
                            <LessonContent section={section} />
                            <div className="flex justify-end">
                                <button type="button" disabled={pending} onClick={finishLearnStep} className={cn(primaryButton, "h-13 w-full px-6 text-base sm:w-auto")}>
                                    {pending ? "Saving…" : "Go to practice"}
                                    <ArrowRight className="size-4" aria-hidden="true" />
                                </button>
                            </div>
                        </div>
                    )}

                    {step === "practice" &&
                        (section.quiz.length ? (
                            <Quiz
                                key={section.quizRoundKey} // a new round remounts the quiz with fresh answers
                                sectionId={section.id}
                                questions={section.quiz}
                                onFinish={finishPracticeStep}
                                finishing={pending}
                                finishLabel={masteryCheck ? "Go to mastery check" : "Complete section"}
                                onRetry={() => run(() => retryQuiz(section.id))}
                            />
                        ) : (
                            <p className="text-[15px] text-muted-foreground">This section has no practice questions.</p>
                        ))}

                    {step === "check" && (
                        <div className="flex flex-col gap-5">
                            <div className="flex flex-col gap-1.5">
                                <span className={cn(eyebrow, "text-brand-ink")}>Mastery check</span>
                                <h2 className="font-heading text-2xl font-bold wrap-break-word sm:text-3xl">{section.title}</h2>
                                <p className="text-[15px] text-muted-foreground">A short interview on each of these goals. Pass it to unlock the next section.</p>
                            </div>
                            <ul className="grid gap-2.5 sm:grid-cols-2">
                                {section.objectives.map((o, i) => (
                                    <li key={o} className="flex items-start gap-3 rounded-2xl bg-muted p-3.5 text-sm font-semibold">
                                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-edge bg-card text-xs tabular-nums">
                                            {i + 1}
                                        </span>
                                        {o}
                                    </li>
                                ))}
                            </ul>

                            {isDone ? (
                                <>
                                    {section.mastery && <MasteryResults mastery={section.mastery} />}
                                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-edge bg-mint p-4 text-on-bright">
                                        <p className="inline-flex items-center gap-2.5 text-[15px] font-bold">
                                            <PartyPopper className="size-5 shrink-0" aria-hidden="true" />
                                            You completed this section.
                                        </p>
                                        <Link href={planHref} className={secondaryButton}>
                                            Back to plan
                                        </Link>
                                    </div>
                                </>
                            ) : (
                                <>
                                    {/* A retry: show what to work on before the next attempt */}
                                    {section.mastery && !section.checkMessages && <MasteryResults mastery={section.mastery} />}
                                    <MasteryInterview
                                        // A new attempt after a retry starts with an empty chat
                                        key={section.mastery ? String(section.mastery.takenOn) : "first"}
                                        sectionId={section.id}
                                        objectives={section.objectives}
                                        initialMessages={section.checkMessages ?? []}
                                        onFinish={() => run(() => finishCheck(section.id))}
                                        finishing={pending}
                                    />
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* Side column (Learn step only) */}
                {step === "learn" && (
                    <aside className="flex flex-col gap-5">
                        {section.resources.length > 0 ? (
                            <section aria-labelledby="resources-heading" className={cn(card, "flex flex-col gap-3 p-5")}>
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
                                                    className={cn(
                                                        "group flex items-center gap-3 rounded-2xl border-2 border-transparent bg-muted p-3 transition-[border-color,translate,scale] duration-150 ease-out hover:-translate-y-px hover:border-edge",
                                                        focusRing
                                                    )}
                                                >
                                                    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl border-2 border-edge", resourceTones[r.kind])}>
                                                        <Icon className="size-4.5" aria-hidden="true" />
                                                    </span>
                                                    <span className="flex min-w-0 flex-1 flex-col">
                                                        <span className="line-clamp-2 text-sm font-semibold">{r.title}</span>
                                                        <span className="text-xs text-muted-foreground">{r.meta}</span>
                                                    </span>
                                                    <ExternalLink className="size-4 shrink-0 text-subtle-foreground transition-colors group-hover:text-foreground" aria-hidden="true" />
                                                    <span className="sr-only">(opens in a new tab)</span>
                                                </a>
                                            </li>
                                        )
                                    })}
                                </ul>
                            </section>
                        ) : (
                            <section className="rounded-3xl border-2 border-dashed border-border-strong p-5">
                                <p className="text-sm text-muted-foreground">No extra resources for this lesson. The lesson has you covered.</p>
                            </section>
                        )}

                        <SectionTutor sectionId={section.id} sectionTitle={section.title} />
                    </aside>
                )}
            </div>

            {/* Errors from any action: a failed quiz score, a skip that isn't allowed, etc. */}
            {error && (
                <p role="alert" className="animate-shake rounded-2xl border-2 border-coral bg-coral-soft p-4 text-[15px] font-medium text-coral-ink">
                    {error}
                </p>
            )}

            {/* Skip: only on the current section, only when the plan allows it */}
            {isCurrent && allowSkipping && (
                <details className="w-full text-sm text-muted-foreground sm:w-auto sm:self-start">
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
                            className={cn(inputClass, "h-11 min-w-0 flex-1")}
                        />
                        <button type="submit" disabled={pending} className={cn(secondaryButton, "w-full sm:w-auto")}>
                            Skip section
                        </button>
                    </form>
                </details>
            )}
        </div>
    )
}

export default LessonFlow
