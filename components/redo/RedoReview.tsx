"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, BookOpen } from "lucide-react"
import type { RedoCard } from "@/lib/server/redo"
import { answerRedo, rateRedo } from "@/app/redo/actions"
import { formatShortDate } from "@/lib/dates"
import { PlanSwatch, card, darkButton, primaryButton, secondaryButton } from "@/components/plans/bits"

type Outcome = { remembered: boolean; resolved: boolean; nextReviewOn: string; picked?: string; answerId?: string; explanation?: string }

// One due item at a time. Each answer is saved before the card shows its feedback.
export default function RedoReview({ items: initialItems }: { items: RedoCard[] }) {
    // The list this session started with. If the page re-renders after an answer (that item is no
    // longer due), the props change but the review keeps going through the same cards.
    const [items] = useState(initialItems)
    const router = useRouter()
    const [index, setIndex] = useState(0)
    const [outcome, setOutcome] = useState<Outcome | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [pending, startTransition] = useTransition()

    const item = items[index]

    if (!item)
        return (
            <section className={`${card} flex flex-col items-start gap-3 p-6`}>
                <h2 className="font-heading text-xl font-bold">All caught up</h2>
                <p className="text-[15px] text-slate-600">You reviewed everything that was due. Items you got right come back later, spaced further apart.</p>
                <Link href="/" className={primaryButton}>
                    Back to dashboard
                </Link>
            </section>
        )

    function pick(choiceId: string) {
        setError(null)
        startTransition(async () => {
            const r = await answerRedo(item.id, choiceId)
            if (!r.ok) return setError(r.error)
            setOutcome({ remembered: !!r.correct, resolved: r.resolved, nextReviewOn: r.nextReviewOn, picked: choiceId, answerId: r.answerId, explanation: r.explanation })
        })
    }

    function rate(gotIt: boolean) {
        setError(null)
        startTransition(async () => {
            const r = await rateRedo(item.id, gotIt)
            if (!r.ok) return setError(r.error)
            setOutcome({ remembered: gotIt, resolved: r.resolved, nextReviewOn: r.nextReviewOn })
        })
    }

    function next() {
        setOutcome(null)
        setError(null)
        setIndex((i) => i + 1)
        if (index + 1 >= items.length) router.refresh() // pick up the new counts on the way out
    }

    return (
        <section aria-label="Review" className={`${card} flex flex-col gap-5 p-4 sm:p-8`}>
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
                <span className="inline-flex min-w-0 items-center gap-2">
                    <PlanSwatch color={item.planColor} className="size-2.5" />
                    <span className="truncate">
                        {item.planName}
                        {item.section && ` · Section ${item.section.number}: ${item.section.title}`}
                    </span>
                </span>
                <span className="shrink-0 font-semibold">
                    {index + 1} of {items.length}
                </span>
            </div>

            <span className="self-start rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand-ink">{item.concept}</span>

            {item.question ? (
                <>
                    <h2 className="font-heading text-xl leading-snug font-bold wrap-break-word sm:text-2xl">{item.question.prompt}</h2>
                    <div role="group" aria-label="Answer choices" className="flex flex-col gap-2.5">
                        {item.question.options.map((o, i) => {
                            const tone = !outcome
                                ? "border-slate-200 bg-white hover:border-brand/50"
                                : o.id === outcome.answerId
                                    ? "border-emerald-500 bg-mint-soft"
                                    : o.id === outcome.picked
                                        ? "border-coral bg-coral-soft"
                                        : "border-slate-200 bg-white opacity-70"
                            return (
                                <button
                                    key={o.id}
                                    type="button"
                                    disabled={!!outcome || pending}
                                    onClick={() => pick(o.id)}
                                    className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-left text-[15px] font-semibold wrap-break-word transition-colors disabled:cursor-default sm:px-4 ${tone}`}
                                >
                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-heading text-sm font-bold">
                                        {String.fromCharCode(65 + i)}
                                    </span>
                                    {o.text}
                                </button>
                            )
                        })}
                    </div>
                </>
            ) : (
                <>
                    <h2 className="font-heading text-xl leading-snug font-bold wrap-break-word sm:text-2xl">Can you explain this now?</h2>
                    <p className="rounded-2xl bg-sun-soft p-4 text-[15px] text-slate-900">{item.prompt}</p>
                    {item.section && (
                        <Link href={item.section.href} className="inline-flex items-center gap-2 self-start text-sm font-semibold text-brand-ink hover:underline">
                            <BookOpen className="size-4" aria-hidden="true" />
                            Reread the lesson
                        </Link>
                    )}
                    {!outcome && (
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <button type="button" disabled={pending} onClick={() => rate(true)} className={primaryButton}>
                                Got it
                            </button>
                            <button type="button" disabled={pending} onClick={() => rate(false)} className={secondaryButton}>
                                Still shaky
                            </button>
                        </div>
                    )}
                </>
            )}

            {outcome && (
                <p role="status" className={`rounded-2xl p-4 text-[15px] leading-relaxed ${outcome.remembered ? "bg-mint-soft text-mint-ink" : "bg-coral-soft text-coral-ink"}`}>
                    <strong>{outcome.remembered ? (item.question ? "Right." : "Nice.") : item.question ? "Not quite." : "No problem."}</strong>{" "}
                    {outcome.explanation && `${outcome.explanation} `}
                    {outcome.resolved ? "That one's done: it won't come back." : `It'll come back on ${formatShortDate(outcome.nextReviewOn)}.`}
                </p>
            )}

            {error && (
                <p role="alert" className="rounded-2xl bg-coral-soft p-4 text-[15px] text-coral-ink">
                    {error}
                </p>
            )}

            {outcome && (
                <div className="flex justify-end">
                    <button type="button" onClick={next} className={`${darkButton} w-full sm:w-auto`}>
                        {index + 1 < items.length ? "Next" : "Finish"}
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </button>
                </div>
            )}
        </section>
    )
}
