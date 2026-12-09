"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, BookOpen, Check, PartyPopper, X } from "lucide-react"
import { cn } from "cn"
import type { RedoCard } from "@/lib/server/redo"
import { answerRedo, rateRedo } from "@/app/redo/actions"
import { formatShortDate } from "@/lib/dates"
import { card, darkButton, eyebrow, primaryButton, secondaryButton } from "@/components/plans/bits"
import { PLAN_COLOR_STYLES } from "@/lib/plan-colors"
import { buttonVariants } from "@/components/ui/button"
import Confetti from "@/components/lesson/Confetti"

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
            // Only reached by finishing the queue in this session, so it gets the celebration
            <section className={cn(card, "flex flex-col items-start gap-4 p-6 shadow-hard sm:p-8")}>
                <span className="relative flex size-16 animate-pop-in items-center justify-center rounded-2xl border-2 border-edge bg-sun text-on-bright shadow-hard-sm">
                    <Confetti />
                    <PartyPopper className="relative size-8" aria-hidden="true" />
                </span>
                <h2 className="font-heading text-3xl font-bold tracking-tight">All caught up</h2>
                <p className="text-[15px] text-muted-foreground">You reviewed everything that was due. Items you got right come back later, spaced further apart.</p>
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
        <section aria-label="Review" className={cn(card, "flex flex-col gap-5 p-4 shadow-hard sm:p-8")}>
            <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
                    <span className="inline-flex min-w-0 items-center gap-2">
                        <span className={cn("inline-flex h-6 shrink-0 items-center rounded-full border-2 border-edge px-2 text-xs font-bold", PLAN_COLOR_STYLES[item.planColor].solid, PLAN_COLOR_STYLES[item.planColor].fg)}>
                            {item.planName}
                        </span>
                        {item.section && <span className="truncate">Section {item.section.number}: {item.section.title}</span>}
                    </span>
                    <span className={cn(eyebrow, "shrink-0")}>
                        {index + 1} of {items.length}
                    </span>
                </div>
                {/* One segment per due item: filled as you go */}
                <div className="flex gap-1.5" aria-hidden="true">
                    {items.map((it, i) => (
                        <span
                            key={it.id}
                            className={cn(
                                "h-3 flex-1 rounded-full border-2 transition-colors duration-200",
                                i < index ? "border-edge bg-primary" : i === index ? "border-edge bg-card" : "border-transparent bg-muted"
                            )}
                        />
                    ))}
                </div>
            </div>

            <span className="self-start rounded-full border-2 border-edge bg-brand-soft px-3 py-0.5 text-xs font-bold text-brand-ink">{item.concept}</span>

            {item.question ? (
                <>
                    <h2 className="font-heading text-2xl leading-snug font-bold wrap-break-word sm:text-3xl">{item.question.prompt}</h2>
                    <div role="group" aria-label="Answer choices" className="flex flex-col gap-2.5">
                        {item.question.options.map((o, i) => {
                            // Same feedback as practice: mint for the answer (pops if you picked it), coral shake for a wrong pick
                            const state = !outcome ? "open" : o.id === outcome.answerId ? "right" : o.id === outcome.picked ? "wrong" : "rest"
                            return (
                                <button
                                    key={o.id}
                                    type="button"
                                    disabled={!!outcome || pending}
                                    onClick={() => pick(o.id)}
                                    className={cn(
                                        "flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-edge px-3 py-2.5 text-left text-[15px] font-semibold wrap-break-word disabled:cursor-default sm:px-4",
                                        state === "open" &&
                                            "bg-card shadow-hard-sm transition-[translate,scale,box-shadow,background-color] duration-150 ease-out hover:-translate-x-px hover:-translate-y-px hover:bg-brand-soft/50 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:opacity-60",
                                        state === "right" && "bg-mint-soft",
                                        state === "right" && o.id === outcome?.picked && "animate-pop-in",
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
                </>
            ) : (
                <>
                    <h2 className="font-heading text-2xl leading-snug font-bold wrap-break-word sm:text-3xl">Can you explain this now?</h2>
                    <p className="rounded-2xl border-2 border-edge bg-sun-soft p-4 text-[15px] text-foreground">{item.prompt}</p>
                    {item.section && (
                        <Link href={item.section.href} className={cn(buttonVariants({ variant: "link" }), "self-start text-sm")}>
                            <BookOpen className="size-4" aria-hidden="true" />
                            Reread the lesson
                        </Link>
                    )}
                    {!outcome && (
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <button type="button" disabled={pending} onClick={() => rate(true)} className={cn(primaryButton, "h-13 px-6 text-base")}>
                                <Check className="size-4.5" strokeWidth={3} aria-hidden="true" />
                                Got it
                            </button>
                            <button type="button" disabled={pending} onClick={() => rate(false)} className={cn(secondaryButton, "h-13 px-6 text-base")}>
                                Still shaky
                            </button>
                        </div>
                    )}
                </>
            )}

            {outcome && (
                <p
                    role="status"
                    className={cn(
                        "animate-rise-in rounded-2xl border-2 p-4 text-[15px] leading-relaxed",
                        outcome.remembered ? "border-mint bg-mint-soft text-mint-ink" : "border-coral bg-coral-soft text-coral-ink"
                    )}
                >
                    <strong>{outcome.remembered ? (item.question ? "Right." : "Nice.") : item.question ? "Not quite." : "No problem."}</strong>{" "}
                    {outcome.explanation && `${outcome.explanation} `}
                    {outcome.resolved ? "That one's done: it won't come back." : `It'll come back on ${formatShortDate(outcome.nextReviewOn)}.`}
                </p>
            )}

            {error && (
                <p role="alert" className="animate-shake rounded-2xl border-2 border-coral bg-coral-soft p-4 text-[15px] font-medium text-coral-ink">
                    {error}
                </p>
            )}

            {outcome && (
                <div className="flex justify-end">
                    <button type="button" onClick={next} className={cn(darkButton, "w-full sm:w-auto")}>
                        {index + 1 < items.length ? "Next" : "Finish"}
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </button>
                </div>
            )}
        </section>
    )
}
