"use client"

import { useState } from "react"
import { ArrowRight, RotateCcw } from "lucide-react"
import { darkButton, primaryButton, secondaryButton } from "@/components/plans/bits"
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
        return (
            <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-1">
                    <span className="text-[13px] font-bold tracking-[0.08em] text-slate-500 uppercase">Practice complete</span>
                    <h2 className="font-heading text-2xl font-bold sm:text-3xl">
                        {correctCount} of {questions.length} correct
                    </h2>
                </div>
                {missed.length > 0 ? (
                    <div className="flex flex-col gap-2 rounded-2xl bg-sun-soft p-4 text-[15px] text-slate-900">
                        <p className="font-semibold">Worth another look:</p>
                        <ul className="list-disc pl-5">
                            {missed.map((q) => (
                                <li key={q.id}>
                                    {q.concept}: {q.prompt}
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : (
                    <p className="rounded-2xl bg-mint-soft p-4 text-[15px] font-semibold text-mint-ink">Perfect score.</p>
                )}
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
                    <span className="shrink-0 text-[15px] font-bold">
                        Question {index + 1} of {questions.length}
                    </span>
                    <span className="min-w-0 truncate rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand-ink">{question.concept}</span>
                </div>
                <div className="flex gap-1.5" aria-hidden="true">
                    {questions.map((q, i) => {
                        const a = answers[q.id]
                        const tone = !a ? (i === index ? "bg-brand" : "bg-slate-200") : a === q.answerId ? "bg-emerald-500" : "bg-coral"
                        return <span key={q.id} className={`h-2 flex-1 rounded-full ${tone}`} />
                    })}
                </div>
            </div>

            <h2 className="font-heading text-xl leading-snug font-bold wrap-break-word sm:text-2xl">{question.prompt}</h2>

            <div role="group" aria-label="Answer choices" className="flex flex-col gap-2.5">
                {question.options.map((o, i) => {
                    const isAnswer = o.id === question.answerId
                    const isPicked = o.id === picked
                    const tone = !picked
                        ? "border-slate-200 bg-white hover:border-brand/50"
                        : isAnswer
                            ? "border-emerald-500 bg-mint-soft"
                            : isPicked
                                ? "border-coral bg-coral-soft"
                                : "border-slate-200 bg-white opacity-70"
                    return (
                        <button
                            key={o.id}
                            type="button"
                            disabled={!!picked}
                            aria-pressed={isPicked}
                            onClick={() => pick(o.id)}
                            className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-left text-[15px] font-semibold wrap-break-word sm:gap-3.5 sm:px-4 sm:text-base transition-colors disabled:cursor-default ${tone}`}
                        >
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-heading text-sm font-bold">
                                {String.fromCharCode(65 + i)}
                            </span>
                            {o.text}
                        </button>
                    )
                })}
            </div>

            {picked && (
                <p
                    role="status"
                    className={`rounded-2xl p-4 text-[15px] leading-relaxed ${picked === question.answerId ? "bg-mint-soft text-mint-ink" : "bg-coral-soft text-coral-ink"}`}
                >
                    <strong>{picked === question.answerId ? "Right." : "Not quite."}</strong> {question.explanation}
                </p>
            )}

            <div className="flex justify-end">
                <button
                    type="button"
                    disabled={!picked}
                    onClick={() => (isLast ? setShowResults(true) : setIndex((i) => i + 1))}
                    className={`${darkButton} w-full sm:w-auto`}
                >
                    {isLast ? "See results" : "Next question"}
                    <ArrowRight className="size-4" aria-hidden="true" />
                </button>
            </div>
        </div>
    )
}

export default Quiz
