import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// One button system for the whole app. `buttonVariants()` returns a class string, so links
// (<Link className={buttonVariants()}>) and the constants in components/plans/bits.tsx share it.
// Press feedback is a quick scale-down; only colour, shadow and transform animate (never layout).
const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-transparent font-semibold whitespace-nowrap outline-none select-none transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out active:not-aria-[haspopup]:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        /** The one main action on a screen */
        default: "bg-primary text-primary-foreground shadow-[0_1px_0_rgb(255_255_255/0.25)_inset] hover:bg-brand-ink",
        /** Bright call to action on a violet surface (e.g. the Up next card) */
        sun: "bg-sun text-foreground hover:bg-sun-soft",
        /** Quiet companion to a primary button */
        secondary: "border-border-strong bg-card text-foreground hover:border-foreground/25 hover:bg-muted",
        /** Tinted, for secondary actions that still want colour */
        soft: "bg-brand-soft text-brand-ink hover:bg-brand-soft/70",
        /** High-contrast neutral (was darkButton) */
        ink: "bg-foreground text-background hover:bg-foreground/85",
        ghost: "text-muted-foreground hover:bg-foreground/5 hover:text-foreground aria-expanded:bg-foreground/5",
        destructive: "border-coral/60 bg-card text-destructive hover:border-destructive hover:bg-coral-soft",
        link: "h-auto! rounded-md px-0! text-brand-ink underline-offset-4 hover:underline active:scale-100",
      },
      size: {
        default: "h-11 px-5 text-sm",
        sm: "h-9 px-3.5 text-sm pointer-coarse:h-11",
        lg: "h-13 px-6 text-base",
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
