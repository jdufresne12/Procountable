import { LevelBadge, OutcomeBadge } from "@/components/plans/bits"
import type { MasteryResult } from "@/lib/server/sections"

const headlines: Record<MasteryOutcome, string> = {
    pass: "You've got this section.",
    "pass-with-gaps": "Passed, with a few things to revisit.",
    retry: "Not quite yet. Review the gaps and try again.",
}

// The rubric from the latest mastery check: one row per objective
export default function MasteryResults({ mastery }: { mastery: MasteryResult }) {
    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
                <OutcomeBadge outcome={mastery.outcome} />
                <p className="font-heading text-lg font-bold">{headlines[mastery.outcome]}</p>
            </div>
            <ul className="flex flex-col gap-2.5">
                {mastery.rubric.map((r) => (
                    <li key={r.objective} className="flex flex-col gap-1.5 rounded-2xl bg-muted p-3.5">
                        <div className="flex items-start justify-between gap-3">
                            <span className="text-sm font-semibold">{r.objective}</span>
                            <LevelBadge level={r.level} />
                        </div>
                        <p className="text-sm text-muted-foreground">{r.note}</p>
                    </li>
                ))}
            </ul>
            {mastery.outcome !== "pass" && (
                <p className="text-sm text-muted-foreground">Gaps were added to your redo queue, so they&apos;ll come back for review.</p>
            )}
        </div>
    )
}
