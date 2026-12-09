"use client"

import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport, type UIMessage } from "ai"
import { useEffect, useRef, useState } from "react"
import { ArrowUp } from "lucide-react"
import { ChatMarkdown } from "@/components/new-plan/ChatMarkdown"
import { cn } from "cn"
import { focusRing, primaryButton } from "@/components/plans/bits"
import { buttonVariants } from "@/components/ui/button"
import { countAnswers, interviewLength, START_MESSAGE } from "@/lib/plans/mastery"

type Props = {
    sectionId: string
    objectives: string[]
    initialMessages: UIMessage[] // an interview already in progress (saved on the server)
    onFinish: () => void
    finishing: boolean
}

/**
 * The mastery interview chat. The server saves every turn and decides when it's over;
 * this only shows progress and turns on "Finish" once every question has an answer.
 */
export default function MasteryInterview({ sectionId, objectives, initialMessages, onFinish, finishing }: Props) {
    const [input, setInput] = useState("")
    const listRef = useRef<HTMLDivElement>(null)
    const { messages, sendMessage, status, error } = useChat({
        id: `check-${sectionId}`,
        messages: initialMessages,
        transport: new DefaultChatTransport({
            api: `/api/sections/${sectionId}/check`,
            // The server has the history: send only the new message
            prepareSendMessagesRequest({ messages }) {
                return { body: { message: messages[messages.length - 1] } }
            },
        }),
    })

    const total = interviewLength(objectives.length)
    const answered = countAnswers(messages)
    const busy = status === "submitted" || status === "streaming"
    const started = messages.length > 0
    const over = answered >= total

    function send(text: string) {
        if (!text.trim() || busy || over) return
        sendMessage({ text })
        setInput("")
    }

    // Follow the newest message as it streams in
    useEffect(() => {
        const el = listRef.current
        if (el) el.scrollTop = el.scrollHeight
    }, [messages])

    if (!started)
        return (
            <div className="flex flex-col items-start gap-3">
                <p className="text-[15px] text-muted-foreground">
                    {total} questions, about 10 minutes. Answer in your own words; there are no hints during the interview. You&apos;ll
                    get a rating for each goal at the end.
                </p>
                <button type="button" onClick={() => send(START_MESSAGE)} disabled={busy} className={cn(primaryButton, "h-13 w-full px-6 text-base sm:w-auto")}>
                    Start interview
                </button>
                {error && (
                    <p role="alert" className="text-sm text-coral-ink">
                        Couldn&apos;t start the interview. Try again.
                    </p>
                )}
            </div>
        )

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
                <span className="text-[15px] font-bold">
                    {over ? "All questions answered" : `Question ${Math.min(answered + 1, total)} of ${total}`}
                </span>
                <div className="flex w-32 gap-1.5" aria-hidden="true">
                    {Array.from({ length: total }, (_, i) => (
                        <span key={i} className={cn("h-3 flex-1 rounded-full border-2 transition-colors duration-200", i < answered ? "border-edge bg-primary" : "border-transparent bg-muted")} />
                    ))}
                </div>
            </div>

            <div ref={listRef} aria-live="polite" className="flex max-h-[28rem] flex-col gap-3 overflow-y-auto">
                {messages.map((m) => (
                    <div
                        key={m.id}
                        className={
                            m.role === "user"
                                ? "max-w-[85%] animate-rise-in self-end rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-[15px] whitespace-pre-wrap wrap-break-word text-primary-foreground"
                                : "max-w-[92%] self-start rounded-2xl rounded-bl-md bg-muted px-3.5 py-2.5 text-[15px] wrap-break-word"
                        }
                    >
                        {m.parts.map((part, i) =>
                            part.type !== "text" ? null : m.role === "user" ? <span key={i}>{part.text}</span> : <ChatMarkdown key={i} text={part.text} />,
                        )}
                    </div>
                ))}
                {status === "submitted" && <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                        <span className="size-1.5 animate-pulse rounded-full bg-current" />
                        Thinking…
                    </p>}
                {error && (
                    <p role="alert" className="rounded-2xl bg-coral-soft p-3 text-sm text-coral-ink">
                        That message didn&apos;t go through. Reload the page to see what was saved, then try again.
                    </p>
                )}
            </div>

            {over ? (
                <button type="button" onClick={onFinish} disabled={finishing || busy} className={cn(primaryButton, "h-13 w-full px-6 text-base sm:w-auto sm:self-start")}>
                    {finishing ? "Grading your answers…" : "Finish and get results"}
                </button>
            ) : (
                <form
                    onSubmit={(e) => {
                        e.preventDefault()
                        send(input)
                    }}
                    className="flex items-end gap-2 rounded-2xl border-2 border-input bg-card py-1.5 pr-1.5 pl-3 transition-[border-color,box-shadow] duration-150 focus-within:border-edge focus-within:shadow-hard-sm"
                >
                    <label htmlFor="check-input" className="sr-only">
                        Your answer
                    </label>
                    <textarea
                        id="check-input"
                        rows={3}
                        value={input}
                        maxLength={4000}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                            // Enter sends, Shift+Enter is a new line
                            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                                e.preventDefault()
                                send(input)
                            }
                        }}
                        placeholder="Your answer…"
                        className="max-h-48 min-w-0 flex-1 resize-none bg-transparent py-1.5 leading-6 outline-none"
                    />
                    <button
                        type="submit"
                        aria-label="Send answer"
                        disabled={!input.trim() || busy}
                        className={cn(buttonVariants({ size: "icon-sm" }), focusRing)}
                    >
                        <ArrowUp className="size-5" aria-hidden="true" />
                    </button>
                </form>
            )}
        </div>
    )
}
