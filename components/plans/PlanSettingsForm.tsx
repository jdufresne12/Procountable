"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check } from "lucide-react"
import type { PlanRules } from "@/lib/plans/rules"
import { planColorClasses } from "@/lib/plan-colors"
import { savePlanSettings } from "@/app/your-plans/actions"
import { useAction } from "@/components/lesson/useAction"
import { focusRing, primaryButton, secondaryButton } from "./bits"

type Props = {
    planId: string
    name: string
    color: PlanColor
    rules: PlanRules
}

const colors: { id: PlanColor; label: string }[] = [
    { id: "violet", label: "Violet" },
    { id: "sun", label: "Sun" },
    { id: "coral", label: "Coral" },
]

const inputClass = "rounded-xl border-2 border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-brand focus:outline-none"

const PlanSettingsForm = ({ planId, name: initialName, color: initialColor, rules }: Props) => {
    const router = useRouter()
    const { run, pending, error } = useAction()
    const [name, setName] = useState(initialName)
    const [color, setColor] = useState(initialColor)
    const [masteryCheck, setMasteryCheck] = useState(rules.masteryCheck)
    const [allowSkipping, setAllowSkipping] = useState(rules.allowSkipping)
    const [remind, setRemind] = useState(rules.reminderTime !== null)
    const [reminderTime, setReminderTime] = useState(rules.reminderTime ?? "19:30")

    const save = () =>
        run(
            () =>
                savePlanSettings(planId, {
                    name,
                    color,
                    masteryCheck,
                    allowSkipping,
                    reminderTime: remind ? reminderTime : "",
                }),
            () => router.push(`/your-plans/${planId}`)
        )

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault()
                save()
            }}
            className="flex flex-col gap-6"
        >
            <div className="flex flex-col gap-1.5">
                <label htmlFor="plan-name" className="text-sm font-bold">
                    Name
                </label>
                <input id="plan-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required className={inputClass} />
            </div>

            <fieldset className="flex flex-col gap-2">
                <legend className="mb-1.5 text-sm font-bold">Color</legend>
                <div className="flex flex-wrap gap-2">
                    {colors.map((c) => (
                        <label
                            key={c.id}
                            className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand ${color === c.id ? "border-brand" : "border-slate-200"}`}
                        >
                            <input type="radio" name="color" value={c.id} checked={color === c.id} onChange={() => setColor(c.id)} className="sr-only" />
                            <span className={`size-4 rounded-full ${planColorClasses[c.id].swatch}`} aria-hidden="true" />
                            {c.label}
                            {color === c.id && <Check className="size-4 text-brand" aria-hidden="true" />}
                        </label>
                    ))}
                </div>
            </fieldset>

            <fieldset className="flex flex-col gap-3">
                <legend className="mb-1.5 text-sm font-bold">Rules</legend>
                <Toggle checked={masteryCheck} onChange={setMasteryCheck} label="Mastery check before each new section">
                    Turning this off on a section that&apos;s already at its check completes that section.
                </Toggle>
                <Toggle checked={allowSkipping} onChange={setAllowSkipping} label="Allow skipping sections">
                    Skips are logged on the plan page.
                </Toggle>
                <div className="flex flex-wrap items-center gap-3">
                    <Toggle checked={remind} onChange={setRemind} label="Email reminder">
                        Reminder emails aren&apos;t sent yet.
                    </Toggle>
                    {remind && (
                        <>
                            <label htmlFor="reminder-time" className="sr-only">
                                Reminder time
                            </label>
                            <input
                                id="reminder-time"
                                type="time"
                                value={reminderTime}
                                onChange={(e) => setReminderTime(e.target.value)}
                                required
                                className={inputClass}
                            />
                        </>
                    )}
                </div>
            </fieldset>

            {error && (
                <p role="alert" className="rounded-2xl bg-coral-soft p-4 text-[15px] text-coral-ink">
                    {error}
                </p>
            )}

            <div className="flex flex-col gap-2 sm:flex-row">
                <button type="submit" disabled={pending} className={primaryButton}>
                    {pending ? "Saving…" : "Save changes"}
                </button>
                <Link href={`/your-plans/${planId}`} className={secondaryButton}>
                    Cancel
                </Link>
            </div>
        </form>
    )
}

function Toggle({
    checked,
    onChange,
    label,
    children,
}: {
    checked: boolean
    onChange: (value: boolean) => void
    label: string
    children?: React.ReactNode
}) {
    return (
        <label className="flex cursor-pointer items-start gap-3">
            <input
                type="checkbox"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                className={`mt-0.5 size-5 shrink-0 accent-brand ${focusRing}`}
            />
            <span className="flex flex-col">
                <span className="text-sm font-semibold">{label}</span>
                {children && <span className="text-xs text-slate-500">{children}</span>}
            </span>
        </label>
    )
}

export default PlanSettingsForm
