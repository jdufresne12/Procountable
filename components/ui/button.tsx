import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// One button system for the whole app. `buttonVariants()` returns a class string, so links
// (<Link className={buttonVariants()}>) and the constants in components/plans/bits.tsx share it.
//
// The "Punchy" signature: solid buttons get a 2px ink outline and a hard offset shadow. Hover nudges
// them toward you; pressing sinks them flat into their shadow (only transform and shadow animate).
// Quiet buttons (ghost, link) skip it and just scale down a touch on press.

/** Outline + hard shadow + sink-on-press. Also used by cards and chips that act like buttons. */
export const punch =
  "border-2 border-edge shadow-hard-sm transition-[translate,scale,box-shadow,background-color,color] duration-150 ease-out hover:-translate-x-px hover:-translate-y-px active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"

const quietPress = "transition-[background-color,color,translate,scale] duration-150 ease-out active:scale-[0.97]"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        /** The one main action on a screen */
        default: `${punch} bg-primary text-primary-foreground hover:bg-primary-hover`,
        /** Bright call to action, especially on coloured surfaces */
        sun: `${punch} bg-sun text-on-bright hover:bg-sun/90`,
        /** Companion to a primary button */
        secondary: `${punch} bg-card text-foreground hover:bg-muted`,
        /** High-contrast neutral (was darkButton) */
        ink: `${punch} bg-foreground text-background hover:bg-foreground/90`,
        /** Tinted, quieter: no outline */
        soft: `${quietPress} bg-brand-soft text-brand-ink hover:bg-brand-soft/70`,
        ghost: `${quietPress} text-muted-foreground hover:bg-foreground/5 hover:text-foreground aria-expanded:bg-foreground/5`,
        destructive: `${punch} bg-card text-destructive hover:bg-coral-soft`,
        link: "h-auto! rounded-md px-0! text-brand-ink underline decoration-2 underline-offset-4 hover:decoration-brand",
      },
      size: {
        default: "h-11 px-5 text-sm",
        sm: "h-9 px-3.5 text-sm pointer-coarse:h-11",
        lg: "h-13 rounded-2xl px-6 text-base",
        icon: "size-11",
        "icon-sm": "size-9 rounded-lg pointer-coarse:size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
