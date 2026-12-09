import { Lightbulb, Sparkles } from "lucide-react"
import { SectionContent } from "@/lib/server/sections"

// Renders the AI-written lesson as simple blocks. When a lesson hasn't been
// generated yet, shows the section's goals instead.
const LessonContent = ({ section }: { section: SectionContent }) => {
    if (!section.lesson?.length) {
        return (
            <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3 rounded-2xl border-2 border-edge bg-brand-soft p-4 text-brand-ink">
                    <Sparkles className="size-5 shrink-0" aria-hidden="true" />
                    <p className="text-[15px] font-semibold">Your lesson for this section hasn&apos;t been written yet.</p>
                </div>
                <p className="text-[15px] text-muted-foreground">{section.summary}</p>
                <h3 className="font-heading text-lg font-bold">What you&apos;ll learn</h3>
                <ul className="flex list-disc flex-col gap-1 pl-5 text-[15px] text-muted-foreground">
                    {section.objectives.map((o) => (
                        <li key={o}>{o}</li>
                    ))}
                </ul>
            </div>
        )
    }

    return (
        <div className="flex min-w-0 flex-col gap-4 text-base leading-relaxed wrap-break-word text-foreground sm:text-[17px]">
            {section.lesson.map((block, i) => {
                switch (block.type) {
                    case "heading":
                        return (
                            <h3 key={i} className="mt-4 font-heading text-2xl font-bold tracking-tight first:mt-0 sm:text-[1.75rem]">
                                {block.text}
                            </h3>
                        )
                    case "paragraph":
                        return <p key={i}>{block.text}</p>
                    case "code":
                        return (
                            <pre
                                key={i}
                                className="overflow-x-auto rounded-2xl border-2 border-edge bg-code p-4 font-mono text-[13px] leading-relaxed text-code-foreground sm:p-5 sm:text-sm"
                            >
                                <code data-language={block.language}>{block.code}</code>
                            </pre>
                        )
                    case "tip":
                        return (
                            <div key={i} className="flex gap-3 rounded-2xl border-2 border-edge bg-sun-soft p-4 text-[15px] text-foreground">
                                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-edge bg-sun text-on-bright">
                                    <Lightbulb className="size-4" aria-hidden="true" />
                                </span>
                                <p>
                                    <strong>{block.title}:</strong> {block.text}
                                </p>
                            </div>
                        )
                }
            })}
        </div>
    )
}

export default LessonContent
