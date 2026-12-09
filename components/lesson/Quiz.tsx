"use client"

import { useState } from "react"
import { ArrowRight, Check, PartyPopper, RotateCcw, X } from "lucide-react"
import { cn } from "cn"
import { darkButton, eyebrow, primaryButton, secondaryButton } from "@/components/plans/bits"
import { PASS_SCORE } from "@/lib/plans/progress"
import Confetti from "./Confetti"
import { submitAnswer } from "@/app/your-plans/[planId]/section/actions"

type Props = {
    sectionId: string
    questions: QuizQuestion[]
    // Left out on a done section with no next tab: the results screen then has no finish button
    onFinish?: () => void
    finishLabel?: string
    finishing?: boolean
    // Starts a new round on the server; the parent remounts this component with the new questions
    onRetry: () => void
}

const Quiz = ({ sectionId, questions, onFinish, finishLabel = "Continue", finishing = false, onRetry }: Props) => {
    const [index, setIndex] = useState(0)
    const [answers, setAnswers] = useState<Record<string, string>>({})
    const [showResults, setShowResults] = useState(false)

    const question = questions[index]
    const picked = answers[question?.id]
    const isLast = index === questions.length - 1
    const correctCount = questions.filter((q) => answers[q.id] === q.answerId).length
    const missed = questions.filter((q) => answers[q.id] && answers[q.id] !== q.answerId)

    const pick = (optionId: string) => {
        setAnswers((prev) => ({ ...prev, [question.id]: optionId }))
        // Save in the background. The server grades it again, and that saved grade is what "finish" checks.
        void submitAnswer(sectionId, { questionId: question.id, choiceId: optionId })
    }

    if (showResults) {
        // Display only: the server's saved grade is what unlocks the next step
        const passed = correctCount / questions.length >= PASS_SCORE
        const perfect = correctCount === questions.length
        return (
            <div className="flex flex-col gap-6">
                <div className="flex flex-col items-start gap-3">
                    <span className={eyebrow}>Practice complete</span>
                    <div className="relative flex items-center gap-4">
                        {passed && <Confetti />}
                        <span
                            className={cn(
                                "relative flex size-16 shrink-0 animate-pop-in items-center justify-center rounded-2xl border-2 border-edge shadow-hard-sm sm:size-20",
                                passed ? "bg-sun text-on-bright" : "bg-card text-foreground"
                            )}
                        >
                            {passed ? <PartyPopper className="size-8 sm:size-9" aria-hidden="true" /> : <RotateCcw className="size-7" aria-hidden="true" />}
                        </span>
                        <h2 className="relative font-heading text-4xl leading-none font-bold tracking-tight tabular-nums sm:text-5xl">
                            {correctCount}
                            <span className="text-muted-foreground">/{questions.length}</span>
                        </h2>
                    </div>
                    <p className="text-lg font-semibold">
                        {perfect ? "Perfect score. You nailed it." : passed ? "Nice work, that's a pass." : "Close. A new round will get you there."}
                    </p>
                </div>
                {missed.length > 0 ? (
                    <div className="flex flex-col gap-2 rounded-2xl border-2 border-edge bg-sun-soft p-4 text-[15px] text-foreground">
                        <p className="font-semibold">Worth another look:</p>
                        <ul className="list-disc pl-5">
                            {missed.map((q) => (
                                <li key={q.id}>
                                    {q.concept}: {q.prompt}
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : null}
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    {onFinish && (
                        <button type="button" onClick={onFinish} disabled={finishing} className={primaryButton}>
                            {finishing ? "Saving…" : finishLabel}
                            <ArrowRight className="size-4" aria-hidden="true" />
                        </button>
                    )}
                    <button type="button" onClick={onRetry} disabled={finishing} className={secondaryButton}>
                        <RotateCcw className="size-4" aria-hidden="true" />
                        {finishing ? "Loading…" : "Retry with new questions"}
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-3">
                    <span className={cn(eyebrow, "shrink-0")}>
                        Question {index + 1} of {questions.length}
                    </span>
                    <span className="min-w-0 truncate rounded-full border-2 border-edge bg-brand-soft px-3 py-0.5 text-xs font-bold text-brand-ink">{question.concept}</span>
                </div>
                {/* One chunky segment per question: green right, coral missed, outlined for the current one */}
                <div className="flex gap-1.5" aria-hidden="true">
                    {questions.map((q, i) => {
                        const a = answers[q.id]
                        const tone = !a
                            ? i === index
                                ? "border-edge bg-card"
                                : "border-transparent bg-muted"
                            : a === q.answerId
                              ? "border-edge bg-mint"
                              : "border-edge bg-coral"
                        return <span key={q.id} className={cn("h-3 flex-1 rounded-full border-2 transition-colors duration-200", tone)} />
                    })}
                </div>
            </div>

            <h2 className="font-heading text-2xl leading-snug font-bold wrap-break-word sm:text-3xl">{question.prompt}</h2>

            <div role="group" aria-label="Answer choices" className="flex flex-col gap-2.5">
                {question.options.map((o, i) => {
                    const isAnswer = o.id === question.answerId
                    const isPicked = o.id === picked
                    // Before answering, options are Punchy buttons. After: the right one turns mint (and pops
                    // if you picked it), a wrong pick turns coral and shakes, the rest fade back.
                    const state = !picked ? "open" : isAnswer ? "right" : isPicked ? "wrong" : "rest"
                    return (
                        <button
                            key={o.id}
                            type="button"
                            disabled={!!picked}
                            aria-pressed={isPicked}
                            onClick={() => pick(o.id)}
                            className={cn(
                                "flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-edge px-3 py-2.5 text-left text-[15px] font-semibold wrap-break-word sm:gap-3.5 sm:px-4 sm:text-base disabled:cursor-default",
                                state === "open" &&
                                    "bg-card shadow-hard-sm transition-[translate,scale,box-shadow,background-color] duration-150 ease-out hover:-translate-x-px hover:-translate-y-px hover:bg-brand-soft/50 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
                                state === "right" && "bg-mint-soft",
                                state === "right" && isPicked && "animate-pop-in",
                                state === "wrong" && "animate-shake bg-coral-soft",
                                state === "rest" && "border-border bg-card opacity-60"
                            )}
                        >
                            <span
                                className={cn(
                                    "flex size-8 shrink-0 items-center justify-center rounded-lg border-2 font-heading text-sm font-bold",
                                    state === "right" ? "border-edge bg-mint text-on-bright" : state === "wrong" ? "border-edge bg-coral text-on-bright" : "border-border bg-muted"
                                )}
                            >
                                {state === "right" ? (
                                    <Check className="size-4" strokeWidth={3} aria-hidden="true" />
                                ) : state === "wrong" ? (
                                    <X className="size-4" strokeWidth={3} aria-hidden="true" />
                                ) : (
                                    String.fromCharCode(65 + i)
                                )}
                            </span>
                            {o.text}
                        </button>
                    )
                })}
            </div>

            {picked && (
                <p
                    role="status"
                    className={cn(
                        "animate-rise-in rounded-2xl border-2 p-4 text-[15px] leading-relaxed",
                        picked === question.answerId ? "border-mint bg-mint-soft text-mint-ink" : "border-coral bg-coral-soft text-coral-ink"
                    )}
                >
                    <strong>{picked === question.answerId ? "Nailed it." : "Not quite."}</strong> {question.explanation}
                </p>
            )}

            <div className="flex justify-end">
                <button
                    type="button"
                    disabled={!picked}
                    onClick={() => (isLast ? setShowResults(true) : setIndex((i) => i + 1))}
                    className={cn(darkButton, "w-full sm:w-auto")}
                >
                    {isLast ? "See results" : "Next question"}
                    <ArrowRight className="size-4" aria-hidden="true" />
                </button>
            </div>
        </div>
    )
}

export default Quiz
