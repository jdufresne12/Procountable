import * as React from "react"
import Link from "next/link"
import { cn } from "cn"

// Link-based tabs (each tab is a URL, e.g. /your-plans?tab=paused), so they work as server
// components and keep the back button. Punchy: an outlined track; the active tab is an ink pill.
// Scrolls sideways on narrow screens instead of clipping.

function TabList({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      data-slot="tab-list"
      className={cn(
        "flex max-w-full gap-1 overflow-x-auto rounded-2xl border-2 border-edge bg-card p-1 [scrollbar-width:none]",
        className
      )}
      {...props}
    />
  )
}

function TabLink({
  active,
  count,
  className,
  children,
  ...props
}: React.ComponentProps<typeof Link> & { active: boolean; count?: number }) {
  return (
    <Link
      data-slot="tab"
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] duration-150 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:h-11",
        active
          ? "bg-foreground text-background"
          : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
        className
      )}
      {...props}
    >
      {children}
      {count !== undefined && (
        <span
          className={cn(
            "min-w-5 rounded-full px-1.5 text-center text-xs tabular-nums",
            active ? "bg-sun text-on-bright" : "bg-foreground/[0.07] text-muted-foreground"
          )}
        >
          {count}
        </span>
      )}
    </Link>
  )
}

export { TabList, TabLink }
