"use client"

import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { useEffect, useRef, useState } from "react"
import { Send, Sparkles } from "lucide-react"
import { cn } from "cn"
import { card, focusRing } from "@/components/plans/bits"
import { buttonVariants } from "@/components/ui/button"
import { ChatMarkdown } from "@/components/new-plan/ChatMarkdown"

type Props = {
    sectionId: string
    sectionTitle: string
}

/**
 * Chat with a tutor that knows this section's lesson and your quiz misses.
 * Not saved: the conversation lives in this component and is sent in full with each message.
 */
export default function SectionTutor({ sectionId, sectionTitle }: Props) {
    const [input, setInput] = useState("")
    const listRef = useRef<HTMLDivElement>(null)
    const { messages, sendMessage, status, error } = useChat({
        id: `tutor-${sectionId}`,
        transport: new DefaultChatTransport({ api: `/api/sections/${sectionId}/tutor` }),
    })

    // "error" counts as idle, so you can try again after a failed reply
    const busy = status === "submitted" || status === "streaming"

    function send() {
        if (!input.trim() || busy) return
        sendMessage({ text: input })
        setInput("")
    }

    // Follow the newest message as it streams in
    useEffect(() => {
        const el = listRef.current
        if (el) el.scrollTop = el.scrollHeight
    }, [messages])

    return (
        <section aria-labelledby="tutor-heading" className={cn(card, "flex flex-col gap-3.5 p-5")}>
            <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-edge bg-sun text-on-bright">
                    <Sparkles className="size-4.5" aria-hidden="true" />
                </span>
                <div>
                    <h2 id="tutor-heading" className="font-heading text-lg font-bold">
                        Section tutor
                    </h2>
                    <p className="text-xs text-muted-foreground">Knows this lesson and your quiz misses</p>
                </div>
            </div>

            <div ref={listRef} aria-live="polite" className="flex max-h-96 flex-col gap-2.5 overflow-y-auto">
                <p className="rounded-2xl rounded-tl-sm bg-muted p-3 text-sm leading-relaxed">
                    Stuck on something in {sectionTitle}? Ask me to explain it another way or give you an extra example.
                </p>
                {messages.map((m) => (
                    <div
                        key={m.id}
                        className={
                            m.role === "user"
                                ? "max-w-[85%] animate-rise-in self-end rounded-2xl rounded-tr-sm bg-primary p-3 text-sm whitespace-pre-wrap wrap-break-word text-primary-foreground"
                                : "rounded-2xl rounded-tl-sm bg-muted p-3 text-sm leading-relaxed wrap-break-word"
                        }
                    >
                        {m.parts.map((part, i) =>
                            part.type !== "text" ? null : m.role === "user" ? <span key={i}>{part.text}</span> : <ChatMarkdown key={i} text={part.text} />,
                        )}
                    </div>
                ))}
                {status === "submitted" && <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <span className="size-1.5 animate-pulse rounded-full bg-current" />
                        Thinking…
                    </p>}
                {error && (
                    <p role="alert" className="rounded-2xl bg-coral-soft p-3 text-sm text-coral-ink">
                        The tutor couldn&apos;t reply. Try again.
                    </p>
                )}
            </div>

            <form
                onSubmit={(e) => {
                    e.preventDefault()
                    send()
                }}
                className="flex gap-2 rounded-2xl border-2 border-input bg-card p-1.5 transition-[border-color,box-shadow] duration-150 focus-within:border-edge focus-within:shadow-hard-sm"
            >
                <label htmlFor="tutor-input" className="sr-only">
                    Ask the tutor
                </label>
                <input
                    id="tutor-input"
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    maxLength={4000}
                    placeholder="Ask about this section…"
                    autoComplete="off"
                    enterKeyHint="send"
                    className="min-w-0 flex-1 bg-transparent px-2 text-sm outline-none"
                />
                <button
                    type="submit"
                    aria-label="Send"
                    disabled={!input.trim() || busy}
                    className={cn(buttonVariants({ size: "icon-sm" }), "size-10 pointer-coarse:size-11", focusRing)}
                >
                    <Send className="size-4" aria-hidden="true" />
                </button>
            </form>
        </section>
    )
}
