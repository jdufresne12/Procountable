import { Fragment, type ReactNode } from "react"

/**
 * The small slice of markdown the intake model writes: **bold**, *italic*, `code`, "- " / "1. " lists,
 * and blank-line paragraphs. Builds React elements (never HTML strings), so nothing in a reply can inject markup.
 * Anything unrecognised, including a half-streamed "**bol", shows as plain text.
 */
export function ChatMarkdown({ text }: { text: string }) {
    return <div className="flex flex-col gap-2">{toBlocks(text)}</div>
}

const bullet = /^\s*[-*•]\s+/
const numbered = /^\s*\d+[.)]\s+/

function toBlocks(text: string): ReactNode[] {
    const blocks: ReactNode[] = []
    const lines = text.trim().split("\n")
    let i = 0

    while (i < lines.length) {
        const line = lines[i]
        if (!line.trim()) {
            i++
            continue
        }

        // A run of list items
        const listKind = bullet.test(line) ? "ul" : numbered.test(line) ? "ol" : null
        if (listKind) {
            const marker = listKind === "ul" ? bullet : numbered
            const items: string[] = []
            while (i < lines.length && marker.test(lines[i])) items.push(lines[i++].replace(marker, ""))
            const List = listKind
            blocks.push(
                <List key={blocks.length} className={`flex flex-col gap-1 pl-5 ${listKind === "ul" ? "list-disc" : "list-decimal"}`}>
                    {items.map((item, j) => (
                        <li key={j}>{inline(item)}</li>
                    ))}
                </List>
            )
            continue
        }

        // A paragraph: lines up to the next blank line or list
        const para: string[] = []
        while (i < lines.length && lines[i].trim() && !bullet.test(lines[i]) && !numbered.test(lines[i])) para.push(lines[i++])
        blocks.push(
            <p key={blocks.length}>
                {para.map((l, j) => (
                    <Fragment key={j}>
                        {j > 0 && <br />}
                        {inline(l)}
                    </Fragment>
                ))}
            </p>
        )
    }
    return blocks
}

// **bold**, *italic* (not "* " or "2 * 3"), `code`. Underscores are left alone so snake_case stays intact.
const inlinePattern = /\*\*(.+?)\*\*|\*(?=\S)(.+?)(?<=\S)\*|`([^`]+)`/g

function inline(text: string): ReactNode[] {
    const out: ReactNode[] = []
    let last = 0
    for (const m of text.matchAll(inlinePattern)) {
        if (m.index > last) out.push(text.slice(last, m.index))
        const key = out.length
        if (m[1] !== undefined) out.push(<strong key={key}>{inline(m[1])}</strong>)
        else if (m[2] !== undefined) out.push(<em key={key}>{m[2]}</em>)
        else out.push(<code key={key} className="rounded bg-foreground/10 px-1 py-0.5 font-mono text-[0.85em]">{m[3]}</code>)
        last = m.index + m[0].length
    }
    if (last < text.length) out.push(text.slice(last))
    return out
}
