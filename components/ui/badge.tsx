import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// Status stickers (Punchy): outlined pills. Tones carry meaning: mint = good, sun = heads-up,
// coral = needs attention, brand = in progress, neutral = everything else.
// Never colour alone: the label says it too.
const badgeVariants = cva(
  "inline-flex h-6 shrink-0 items-center gap-1 rounded-full border-2 border-edge px-2.5 text-xs font-bold whitespace-nowrap [&_svg]:size-3.5 [&_svg]:shrink-0",
  {
    variants: {
      tone: {
        neutral: "bg-card text-foreground",
        brand: "bg-brand-soft text-brand-ink",
        sun: "bg-sun-soft text-sun-ink",
        coral: "bg-coral-soft text-coral-ink",
        mint: "bg-mint-soft text-mint-ink",
        solid: "bg-foreground text-background",
        bright: "bg-sun text-on-bright",
        outline: "border-dashed bg-transparent text-muted-foreground",
      },
    },
    defaultVariants: { tone: "neutral" },
  }
)

function Badge({ className, tone, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ tone }), className)} {...props} />
}

export { Badge, badgeVariants }
