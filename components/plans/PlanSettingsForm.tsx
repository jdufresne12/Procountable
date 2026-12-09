"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check } from "lucide-react"
import type { PlanRules } from "@/lib/plans/rules"
import { PLAN_COLOR_STYLES } from "@/lib/plan-colors"
import { inputClass as fieldClass } from "@/components/ui/input"
import { savePlanSettings } from "@/app/your-plans/actions"
import { useAction } from "@/components/lesson/useAction"
import { focusRing, primaryButton, secondaryButton } from "./bits"

type Props = {
    planId: string
    name: string
    color: PlanColor
    rules: PlanRules
}

const colors = Object.keys(PLAN_COLOR_STYLES) as PlanColor[]

const inputClass = `${fieldClass} h-11`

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

            <fieldset className="flex flex-col gap-3">
                <legend className="mb-1.5 text-sm font-bold">Color</legend>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
                    {/* Native radios (visually hidden) keep arrow keys and screen readers working */}
                    <div className="grid grid-cols-5 gap-x-2 gap-y-3 sm:gap-x-3">
                        {colors.map((id) => {
                            const c = PLAN_COLOR_STYLES[id]
                            const selected = color === id
                            return (
                                <label key={id} className="group flex cursor-pointer flex-col items-center gap-1.5">
                                    <input
                                        type="radio"
                                        name="color"
                                        value={id}
                                        checked={selected}
                                        onChange={() => setColor(id)}
                                        className="peer sr-only"
                                    />
                                    <span
                                        className={`flex size-11 items-center justify-center rounded-full ring-offset-2 ring-offset-card transition-[translate,scale,box-shadow] duration-150 ease-out group-hover:scale-105 group-active:scale-95 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring ${c.solid} ${c.fg} ${selected ? `ring-[3px] ${c.ring}` : ""}`}
                                        aria-hidden="true"
                                    >
                                        {selected && <Check className="size-5 animate-pop-in" strokeWidth={3} />}
                                    </span>
                                    <span className={`text-xs ${selected ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                                        {c.label}
                                    </span>
                                </label>
                            )
                        })}
                    </div>

                    {/* Live preview: how the plan's card will look */}
                    <div
                        aria-hidden="true"
                        className={`flex min-w-0 flex-1 flex-col gap-3 rounded-2xl border-2 border-edge p-4 transition-colors duration-200 sm:max-w-64 ${PLAN_COLOR_STYLES[color].soft}`}
                    >
                        <div className="flex items-center gap-2">
                            <span className={`size-3 shrink-0 rounded-full ${PLAN_COLOR_STYLES[color].solid}`} />
                            <span className={`truncate font-heading text-sm font-bold ${PLAN_COLOR_STYLES[color].ink}`}>
                                {name.trim() || "Your plan"}
                            </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-card/70">
                            <div className={`h-full w-2/5 rounded-full ${PLAN_COLOR_STYLES[color].solid}`} />
                        </div>
                        <span className={`text-xs font-semibold ${PLAN_COLOR_STYLES[color].ink}`}>Preview</span>
                    </div>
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
                {children && <span className="text-xs text-muted-foreground">{children}</span>}
            </span>
        </label>
    )
}

export default PlanSettingsForm
