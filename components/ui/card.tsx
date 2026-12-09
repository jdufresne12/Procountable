import * as React from "react"
import { cn } from "cn"

// Cards (Punchy): 24px radius and a 2px ink outline. Reading surfaces stay flat.
// `interactive` (cards that are links) adds the hard shadow: lifts on hover, sinks on press.
//
// The movement is driven by a still wrapper (`liftGroup`), never by the card's own :hover. If the card
// itself were the hover target, lifting it would pull its edge out from under the cursor, the hover would
// end, it would drop back, and it would flicker. Put `liftGroup` on a parent and `cardInteractive` on the card.
const cardBase = "rounded-3xl border-2 border-edge bg-card text-card-foreground"
/** A quieter surface for long reading (lesson text) or nested panels: hairline, no ink outline */
const cardQuiet = "rounded-3xl border border-border bg-card text-card-foreground"
const liftGroup = "group/lift"
const cardInteractive =
  "shadow-hard transition-[translate,box-shadow] duration-150 ease-out group-hover/lift:-translate-x-0.5 group-hover/lift:-translate-y-0.5 group-hover/lift:shadow-hard-lg group-active/lift:translate-x-[5px] group-active/lift:translate-y-[5px] group-active/lift:shadow-none"

function Card({
  className,
  interactive = false,
  ...props
}: React.ComponentProps<"div"> & { interactive?: boolean }) {
  const card = (
    <div
      data-slot="card"
      className={cn(cardBase, "flex flex-col gap-4 p-6", interactive && cardInteractive, className)}
      {...props}
    />
  )
  return interactive ? <div className={liftGroup}>{card}</div> : card
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("flex flex-col gap-1", className)} {...props} />
}

function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return (
    <h3
      data-slot="card-title"
      className={cn("font-heading text-lg leading-snug font-bold tracking-tight", className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="card-description" className={cn("text-sm text-muted-foreground", className)} {...props} />
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn(className)} {...props} />
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn("-mx-6 -mb-6 flex items-center gap-3 border-t-2 border-edge px-6 py-4", className)}
      {...props}
    />
  )
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, cardBase, cardQuiet, cardInteractive, liftGroup }
