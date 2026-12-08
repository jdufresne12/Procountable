"use client"

import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport, type UIMessage } from "ai"
import { useEffect, useRef, useState } from "react"
import { ArrowUp } from "lucide-react"
import { ChatMarkdown } from "@/components/new-plan/ChatMarkdown"
import { focusRing, primaryButton } from "@/components/plans/bits"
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
                <p className="text-[15px] text-slate-600">
                    {total} questions, about 10 minutes. Answer in your own words; there are no hints during the interview. You&apos;ll
                    get a rating for each goal at the end.
                </p>
                <button type="button" onClick={() => send(START_MESSAGE)} disabled={busy} className={`${primaryButton} w-full sm:w-auto`}>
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
                        <span key={i} className={`h-2 flex-1 rounded-full ${i < answered ? "bg-brand" : "bg-slate-200"}`} />
                    ))}
                </div>
            </div>

            <div ref={listRef} aria-live="polite" className="flex max-h-[28rem] flex-col gap-3 overflow-y-auto">
                {messages.map((m) => (
                    <div
                        key={m.id}
                        className={
                            m.role === "user"
                                ? "max-w-[85%] self-end rounded-2xl rounded-br-md bg-brand px-3.5 py-2.5 text-[15px] whitespace-pre-wrap wrap-break-word text-white"
                                : "max-w-[92%] self-start rounded-2xl rounded-bl-md bg-slate-100 px-3.5 py-2.5 text-[15px] wrap-break-word"
                        }
                    >
                        {m.parts.map((part, i) =>
                            part.type !== "text" ? null : m.role === "user" ? <span key={i}>{part.text}</span> : <ChatMarkdown key={i} text={part.text} />,
                        )}
                    </div>
                ))}
                {status === "submitted" && <p className="text-sm text-slate-500">Thinking…</p>}
                {error && (
                    <p role="alert" className="rounded-2xl bg-coral-soft p-3 text-sm text-coral-ink">
                        That message didn&apos;t go through. Reload the page to see what was saved, then try again.
                    </p>
                )}
            </div>

            {over ? (
                <button type="button" onClick={onFinish} disabled={finishing || busy} className={`${primaryButton} w-full sm:w-auto sm:self-start`}>
                    {finishing ? "Grading your answers…" : "Finish and get results"}
                </button>
            ) : (
                <form
                    onSubmit={(e) => {
                        e.preventDefault()
                        send(input)
                    }}
                    className="flex items-end gap-2 rounded-xl border-2 border-brand bg-white py-1.5 pr-1.5 pl-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand"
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
                        className={`flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white transition-colors hover:bg-brand-ink disabled:bg-slate-200 disabled:text-slate-500 ${focusRing}`}
                    >
                        <ArrowUp className="size-5" aria-hidden="true" />
                    </button>
                </form>
            )}
        </div>
    )
}
