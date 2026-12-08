/**
 * Plan colours. One plan keeps its colour everywhere: cards, calendar, session rows, stepper.
 * Tokens live in app/globals.css (--plan-<name>, -soft, -ink, -fg). Class names are written out
 * in full (never built from strings) so Tailwind can find them.
 *
 *   solid  fills, swatches, progress bars
 *   soft   tinted surfaces (cards, calendar pills)
 *   ink    text and icons on soft or white (AA)
 *   fg     text on the solid colour (white or ink, whichever passes AA)
 */
export type PlanColorStyle = {
    label: string
    solid: string
    soft: string
    ink: string
    fg: string
    /** Text colour of `ink`, for borders/rings that should match */
    ring: string
    /** Kept for existing callers */
    swatch: string
    bar: string
    chip: string
}

// Ordered round the colour wheel, which is also the order the picker shows them in
export const PLAN_COLOR_STYLES = {
    violet: { label: "Violet", solid: "bg-plan-violet", soft: "bg-plan-violet-soft", ink: "text-plan-violet-ink", fg: "text-plan-violet-fg", ring: "ring-plan-violet border-plan-violet" },
    berry: { label: "Berry", solid: "bg-plan-berry", soft: "bg-plan-berry-soft", ink: "text-plan-berry-ink", fg: "text-plan-berry-fg", ring: "ring-plan-berry border-plan-berry" },
    rose: { label: "Rose", solid: "bg-plan-rose", soft: "bg-plan-rose-soft", ink: "text-plan-rose-ink", fg: "text-plan-rose-fg", ring: "ring-plan-rose border-plan-rose" },
    coral: { label: "Coral", solid: "bg-plan-coral", soft: "bg-plan-coral-soft", ink: "text-plan-coral-ink", fg: "text-plan-coral-fg", ring: "ring-plan-coral border-plan-coral" },
    sun: { label: "Sun", solid: "bg-plan-sun", soft: "bg-plan-sun-soft", ink: "text-plan-sun-ink", fg: "text-plan-sun-fg", ring: "ring-plan-sun border-plan-sun" },
    lime: { label: "Lime", solid: "bg-plan-lime", soft: "bg-plan-lime-soft", ink: "text-plan-lime-ink", fg: "text-plan-lime-fg", ring: "ring-plan-lime border-plan-lime" },
    mint: { label: "Mint", solid: "bg-plan-mint", soft: "bg-plan-mint-soft", ink: "text-plan-mint-ink", fg: "text-plan-mint-fg", ring: "ring-plan-mint border-plan-mint" },
    teal: { label: "Teal", solid: "bg-plan-teal", soft: "bg-plan-teal-soft", ink: "text-plan-teal-ink", fg: "text-plan-teal-fg", ring: "ring-plan-teal border-plan-teal" },
    sky: { label: "Sky", solid: "bg-plan-sky", soft: "bg-plan-sky-soft", ink: "text-plan-sky-ink", fg: "text-plan-sky-fg", ring: "ring-plan-sky border-plan-sky" },
    ink: { label: "Ink", solid: "bg-plan-ink", soft: "bg-plan-ink-soft", ink: "text-plan-ink-ink", fg: "text-plan-ink-fg", ring: "ring-plan-ink border-plan-ink" },
} as const satisfies Record<PlanColor, Omit<PlanColorStyle, "swatch" | "bar" | "chip">>

export type PlanColorName = keyof typeof PLAN_COLOR_STYLES

function withLegacy(name: PlanColorName): PlanColorStyle {
    const s = PLAN_COLOR_STYLES[name]
    return { ...s, swatch: s.solid, bar: s.solid, chip: `${s.soft} ${s.ink}` }
}

/** Styles for every plan colour (the plan_color enum). */
export const planColorClasses = Object.fromEntries(
    (Object.keys(PLAN_COLOR_STYLES) as PlanColorName[]).map((name) => [name, withLegacy(name)])
) as Record<PlanColor, PlanColorStyle>

/** Swatch class per colour */
export const dotClasses = Object.fromEntries(
    (Object.keys(PLAN_COLOR_STYLES) as PlanColorName[]).map((name) => [name, PLAN_COLOR_STYLES[name].solid])
) as Record<PlanColor, string>

// The order new plans take colours in: neighbours are far apart on the wheel, so two plans
// started back to back never look alike.
const PICK_ORDER: PlanColor[] = ["violet", "sun", "teal", "rose", "sky", "lime", "coral", "berry", "mint", "ink"]

/** The first colour none of the user's active plans use (or violet when all are taken). */
export function nextPlanColor(used: PlanColor[]): PlanColor {
    return PICK_ORDER.find((c) => !used.includes(c)) ?? "violet"
}

export const neutralChip = "bg-foreground/[0.06] text-muted-foreground"
