"use client"

import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { useEffect, useRef, useState } from "react"
import { ArrowUp } from "lucide-react"
import type { IntakeUIMessage } from "@/lib/ai/intake-tools"
import { missingIntakeFields, type Intake } from "@/lib/ai/intake"
import { darkButton, focusRing } from "../plans/bits"
import { ChatMarkdown } from "./ChatMarkdown"

const chipsFor: Partial<Record<keyof Intake, string[]>> = {
    level: ["Brand new", "Some experience", "Pretty comfortable"],
    hoursPerWeek: ["2 hrs/week", "5 hrs/week", "8 hrs/week"],
    studyDays: ["Weekdays", "Weekends", "Every day"],
    weeks: ["2 weeks", "1 month", "3 months"],
}

// The newest saved intake: the last successful updateIntake result, or what the page loaded
function latestIntake(messages: IntakeUIMessage[], fallback: Partial<Intake>) {
    let intake = fallback
    for (const m of messages)
        for (const p of m.parts)
            if (p.type === "tool-updateIntake" && p.state === "output-available") intake = p.output.intake
    return intake
}

type Props = {
    id: string
    initialMessages: IntakeUIMessage[]
    initialIntake: Partial<Intake>
    initialPrompt?: string // from a starter chip: sent once, as if typed
    onDraftRequest: () => void
    drafting: boolean
    hasDraft: boolean
}

export default function IntakeChat({ id, initialMessages, initialIntake, initialPrompt, onDraftRequest, drafting, hasDraft }: Props) {
    const [input, setInput] = useState("")
    const inputRef = useRef<HTMLTextAreaElement>(null)
    const { messages, sendMessage, status } = useChat<IntakeUIMessage>({
        id,
        messages: initialMessages,
        transport: new DefaultChatTransport({
            api: "/api/chat",
            prepareSendMessagesRequest({ messages, id }) {
                return { body: { message: messages[messages.length - 1], id } }
            },
        }),
    })

    // Send the starter goal once. It waits one tick, and cleanup cancels that wait: in dev, React mounts,
    // unmounts and remounts, and useChat's unmount cleanup calls chat.stop(), which silently drops a message
    // sent during the first mount. Sending from the timer means only the mount that stays sends it.
    // The ref stops a re-run of this effect from sending twice; dropping ?starter stops a reload from resending.
    const sentStarter = useRef(false)
    useEffect(() => {
        if (!initialPrompt || sentStarter.current || initialMessages.length > 0) return
        const timer = setTimeout(() => {
            sentStarter.current = true
            sendMessage({ text: initialPrompt })
            window.history.replaceState(null, "", `/your-plans/new?draft=${id}`)
        }, 0)
        return () => clearTimeout(timer)
    }, [initialPrompt, initialMessages.length, sendMessage, id])

    const intake = latestIntake(messages, initialIntake)
    const missing = missingIntakeFields(intake)
    const chips = status === "ready" && missing.length ? chipsFor[missing[0]] : undefined

    function send(text: string) {
        if (!text.trim() || status !== "ready") return
        sendMessage({ text })
        setInput("")
    }

    // Grow the box with what's typed (up to its max height, then it scrolls); shrinks back after sending
    useEffect(() => {
        const el = inputRef.current
        if (!el) return
        el.style.height = "auto"
        el.style.height = `${el.scrollHeight}px`
    }, [input])

    return (
        <section aria-label="Intake chat" className="flex flex-col gap-4">
            <section className="flex flex-col gap-3">
                {messages.map((m) => (
                    <div
                        key={m.id}
                        className={m.role === "user"
                            ? "max-w-[85%] self-end rounded-2xl rounded-br-md bg-brand px-3.5 py-2.5 whitespace-pre-wrap wrap-break-word text-white"
                            : "flex max-w-[92%] flex-col gap-1 self-start rounded-2xl rounded-bl-md bg-slate-100 px-3.5 py-2.5 wrap-break-word"}
                    >
                        {m.parts.map((part, i) => {
                            switch (part.type) {
                                case "text":
                                    // Your own messages stay exactly as typed; the AI's get light markdown
                                    return m.role === "user" ? <span key={i}>{part.text}</span> : <ChatMarkdown key={i} text={part.text} />
                                case "tool-updateIntake":
                                    if (part.state === "output-available")
                                        return <span key={i} className="text-xs text-slate-500">Saved: {Object.keys(part.input).join(", ")}</span>
                                    if (part.state === "output-error")
                                        return <span key={i} className="text-xs text-coral-ink">Couldn&apos;t save: {part.errorText}</span>
                                    return <span key={i} className="text-xs text-slate-500">Saving…</span>
                                default:
                                    return null
                            }
                        })}
                    </div>
                ))}

                {chips && (
                    <div className="flex flex-wrap gap-2">
                        {chips.map((c) => (
                            <button key={c} type="button" onClick={() => send(c)} className={`min-h-10 rounded-full border-2 border-brand-soft bg-white px-4 py-1.5 text-sm font-semibold text-brand-ink hover:bg-brand-soft ${focusRing}`}>
                                {c}
                            </button>
                        ))}
                    </div>
                )}

                {missing.length === 0 && !hasDraft && (
                    <button type="button" onClick={onDraftRequest} disabled={drafting || status !== "ready"} className={`${darkButton} w-full sm:w-auto sm:self-start`}>
                        {drafting ? "Drafting…" : "Draft my plan"}
                    </button>
                )}

                {/* Stays above the keyboard while you scroll back through the conversation on a phone */}
                <form
                    onSubmit={(e) => { e.preventDefault(); send(input) }}
                    className="sticky bottom-0 -mx-1 bg-background px-1 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
                >
                    {/* One box: the border and focus ring live on the wrapper, the textarea and button sit inside it */}
                    <div className="flex items-end gap-2 rounded-xl border-2 border-brand bg-white py-1.5 pr-1.5 pl-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand">
                        <label htmlFor="intake-input" className="sr-only">Your reply</label>
                        <textarea
                            ref={inputRef}
                            id="intake-input"
                            rows={1}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                                // Enter sends, Shift+Enter is a new line. isComposing: don't send mid-word with an IME keyboard.
                                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                                    e.preventDefault()
                                    send(input)
                                }
                            }}
                            placeholder={messages.length ? "Reply…" : "What do you want to learn?"}
                            enterKeyHint="send"
                            autoComplete="off"
                            // Still scrolls past max height, just without a visible scrollbar
                            className="max-h-40 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-1.5 leading-6 outline-none scrollbar-none [&::-webkit-scrollbar]:hidden"
                        />
                        <button
                            type="submit"
                            aria-label="Send"
                            disabled={!input.trim() || status !== "ready"}
                            className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white transition-colors hover:bg-brand-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-ink disabled:bg-slate-200 disabled:text-slate-500"
                        >
                            <ArrowUp className="size-5" aria-hidden="true" />
                        </button>
                    </div>
                </form>
            </section>
        </section>
    )
}