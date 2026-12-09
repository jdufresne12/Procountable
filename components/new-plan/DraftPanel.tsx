"use client"

import { useState } from "react"
import { Pencil, RefreshCcw } from "lucide-react"
import { cn } from "cn"
import { inputClass } from "@/components/ui/input"
import { buttonVariants } from "@/components/ui/button"
import type { DeepPartial } from "ai"
import type { Outline } from "@/lib/ai/outline"
import { defaultPlanRules, type PlanRules } from "@/lib/plans/rules"
import { card, eyebrow, focusRing, primaryButton, secondaryButton } from "@/components/plans/bits"

type Props = {
    outline: DeepPartial<Outline> | undefined
    streaming: boolean
    problems: string[]
    onRegenerate: (note?: string) => void
    onStop: () => void
    onSaveSection: (index: number, edit: { title: string; summary: string }) => Promise<string | null>
    onCommit: (rules: PlanRules) => void
    committing: boolean
}

export default function DraftPanel({ outline, streaming, problems, onRegenerate, onStop, onSaveSection, onCommit, committing }: Props) {
    const [note, setNote] = useState("")
    const [rules, setRules] = useState<PlanRules>(defaultPlanRules)
    const sections = outline?.sections ?? []
    const totalHours = Math.round(sections.reduce((sum, s) => sum + (s?.minutes ?? 0), 0) / 60)

    return (
        <section aria-labelledby="draft-heading" aria-busy={streaming} className={cn(card, "flex min-w-0 flex-col gap-5 p-4 shadow-hard-lg sm:p-6")}>
            <div className="flex items-start justify-between gap-3">
                <h2 id="draft-heading" className="min-w-0 font-heading text-xl font-bold wrap-break-word sm:text-2xl">
                    {outline?.name ?? "Drafting your plan…"}
                </h2>
                <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-edge bg-sun px-3 py-0.5 text-xs font-bold text-on-bright")}>
                    {streaming && <span className="size-1.5 animate-pulse rounded-full bg-current" aria-hidden="true" />}
                    {streaming ? "Writing…" : "Draft"}
                </span>
            </div>
            {outline?.goal && <p className="text-[15px] leading-relaxed text-muted-foreground">{outline.goal}</p>}

            {outline?.fits === false && outline.fitNote && (
                <p className="rounded-2xl border-2 border-coral bg-coral-soft p-3 text-sm text-coral-ink">{outline.fitNote}</p>
            )}

            <dl className="grid grid-cols-3 gap-2">
                <Stat label="Length" value={outline?.weeks ? `${outline.weeks} weeks` : "…"} tone="bg-brand-soft" />
                <Stat label="Sections" value={String(sections.length)} tone="bg-sun-soft" />
                <Stat label="Total" value={`${totalHours} hrs`} tone="bg-coral-soft" />
            </dl>

            <ol className="flex flex-col gap-2">
                {sections.map((s, i) => (
                    <SectionRow key={i} index={i} section={s} editable={!streaming} onSave={onSaveSection} />
                ))}
            </ol>

            {problems.length > 0 && (
                <ul className="rounded-2xl border-2 border-coral bg-coral-soft p-3 text-sm text-coral-ink">
                    {problems.map((p) => <li key={p}>{p}</li>)}
                </ul>
            )}

            <fieldset className="flex flex-col gap-1">
                <legend className={cn(eyebrow, "mb-2")}>Plan rules</legend>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
                    <input type="checkbox" checked={rules.masteryCheck} className="size-5 accent-brand"
                        onChange={(e) => setRules({ ...rules, masteryCheck: e.target.checked })} />
                    Mastery interview before each new section
                </label>
                <label className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1.5 py-1 text-[15px]">
                    <input type="checkbox" checked={rules.reminderTime !== null} className="size-5 accent-brand"
                        onChange={(e) => setRules({ ...rules, reminderTime: e.target.checked ? "19:30" : null })} />
                    Email reminder each study day at
                    <input type="time" aria-label="Reminder time" value={rules.reminderTime ?? "19:30"} disabled={rules.reminderTime === null}
                        onChange={(e) => setRules({ ...rules, reminderTime: e.target.value })}
                        className="rounded-lg border-2 border-input bg-card px-2 py-1 text-sm disabled:opacity-50" />
                </label>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
                    <input type="checkbox" checked={rules.allowSkipping} className="size-5 accent-brand"
                        onChange={(e) => setRules({ ...rules, allowSkipping: e.target.checked })} />
                    Allow skipping a section (logged)
                </label>
            </fieldset>

            {streaming ? (
                <button type="button" onClick={onStop} className={secondaryButton}>Stop</button>
            ) : (
                <div className="flex flex-col gap-2">
                    <label htmlFor="revise-note" className={eyebrow}>
                        Ask for changes
                    </label>
                    <input
                        id="revise-note"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="e.g. more hands-on practice"
                        className={cn(inputClass, "h-11")}
                    />
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => onCommit(rules)} disabled={committing} className={cn(primaryButton, "h-13 flex-1 basis-40 text-base")}>
                            {committing ? "Creating your plan…" : "Commit plan"}
                        </button>
                        <button type="button" onClick={() => { onRegenerate(note || undefined); setNote("") }} className={cn(secondaryButton, "h-13 flex-1 basis-32 sm:flex-none")}>
                            <RefreshCcw className="size-4" aria-hidden="true" />
                            {note ? "Revise" : "Regenerate"}
                        </button>
                    </div>
                </div>
            )}
        </section>
    )
}

function Stat({ label, value, tone }: { label: string; value: string; tone: string }) {
    return (
        <div className={cn("min-w-0 rounded-2xl border-2 border-edge p-2.5 text-foreground sm:p-3", tone)}>
            <dt className="text-xs font-medium opacity-80">{label}</dt>
            <dd className="truncate font-heading text-lg font-bold sm:text-xl">{value}</dd>
        </div>
    )
}

function SectionRow({ index, section, editable, onSave }: {
    index: number
    section: DeepPartial<Outline>["sections"] extends (infer T)[] | undefined ? T : never
    editable: boolean
    onSave: Props["onSaveSection"]
}) {
    const [editing, setEditing] = useState(false)
    const [title, setTitle] = useState(section?.title ?? "")
    const [summary, setSummary] = useState(section?.summary ?? "")
    const [error, setError] = useState<string | null>(null)

    if (editing)
        return (
            <li className="flex flex-col gap-2 rounded-2xl border-2 border-edge bg-muted p-3">
                <input aria-label="Section title" value={title} onChange={(e) => setTitle(e.target.value)} className={cn(inputClass, "h-11 font-semibold")} />
                <input aria-label="Section summary" value={summary} onChange={(e) => setSummary(e.target.value)} className={cn(inputClass, "h-11")} />
                {error && <p className="text-xs text-coral-ink">{error}</p>}
                <div className="flex gap-2">
                    <button type="button" className={primaryButton} onClick={async () => {
                        const problem = await onSave(index, { title, summary })
                        if (problem) setError(problem)
                        else setEditing(false)
                    }}>Save</button>
                    <button type="button" className={secondaryButton} onClick={() => setEditing(false)}>Cancel</button>
                </div>
            </li>
        )

    return (
        // Rises in once as it streams into the list (keyed by index, so it doesn't replay while text fills in)
        <li className="flex animate-rise-in items-center gap-2.5 rounded-2xl bg-muted p-2.5 sm:gap-3 sm:p-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border-2 border-edge bg-foreground font-heading text-sm font-bold text-background">{index + 1}</span>
            <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[15px] font-semibold">{section?.title ?? "…"}</span>
                <span className="truncate text-[13px] text-muted-foreground">{section?.summary ?? ""}</span>
            </span>
            {section?.week && (
                <span className="shrink-0 rounded-full border-2 border-edge bg-card px-2 py-0.5 text-xs font-bold sm:px-2.5"><span className="hidden sm:inline">Week </span><span className="sm:hidden">W</span>{section.week}</span>
            )}
            {editable && (
                <button type="button" aria-label={`Edit ${section?.title ?? "section"}`} onClick={() => {
                    setTitle(section?.title ?? ""); setSummary(section?.summary ?? ""); setError(null); setEditing(true)
                }} className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), focusRing)}>
                    <Pencil className="size-4" aria-hidden="true" />
                </button>
            )}
        </li>
    )
}