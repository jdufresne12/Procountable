import * as React from "react"
import { cn } from "cn"

// A progress bar. The fill is moved with transform (not width), so changes animate smoothly
// without layout work. Pass the fill colour as a class (e.g. a plan colour's `bar` class).
// Light fills (sun, lime, ...) are under 3:1 against white, so always show the number nearby.

function Progress({
  value,
  label,
  className,
  fillClassName = "bg-primary",
  trackClassName = "bg-foreground/[0.08]",
}: {
  value: number
  label: string
  className?: string
  fillClassName?: string
  trackClassName?: string
}) {
  const v = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div
      data-slot="progress"
      role="progressbar"
      aria-label={label}
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2.5 overflow-hidden rounded-full", trackClassName, className)}
    >
      <div
        className={cn(
          "h-full w-full rounded-full transition-transform duration-700 ease-out-quint",
          fillClassName
        )}
        style={{ transform: `translateX(${v - 100}%)` }}
      />
    </div>
  )
}

export { Progress }
