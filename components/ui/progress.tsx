import * as React from "react"
import { cn } from "cn"

// A progress bar. The fill is moved with transform (not width), so changes animate smoothly
// without layout work. Pass the fill colour as a class (e.g. a plan colour's `bar` class).
// "chunky" (default) is the Punchy look: an ink-outlined track with an ink edge on the fill.
// Light fills (sun, lime, ...) are under 3:1 against white, so always show the number nearby.

function Progress({
  value,
  label,
  className,
  fillClassName = "bg-primary",
  trackClassName,
  variant = "chunky",
}: {
  value: number
  label: string
  className?: string
  fillClassName?: string
  trackClassName?: string
  variant?: "chunky" | "thin"
}) {
  const chunky = variant === "chunky"
  const v = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div
      data-slot="progress"
      role="progressbar"
      aria-label={label}
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "overflow-hidden rounded-full",
        chunky ? "h-4 border-2 border-edge bg-muted" : "h-2 bg-foreground/[0.08]",
        trackClassName,
        className
      )}
    >
      <div
        className={cn(
          "h-full w-full transition-transform duration-700 ease-out-quint",
          chunky ? "border-r-2 border-edge" : "rounded-full",
          v === 0 && "border-r-0",
          fillClassName
        )}
        style={{ transform: `translateX(${v - 100}%)` }}
      />
    </div>
  )
}

export { Progress }
