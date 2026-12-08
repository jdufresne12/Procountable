import * as React from "react"
import Link from "next/link"
import { cn } from "cn"

// Link-based tabs (each tab is a URL, e.g. /your-plans?tab=paused), so they work as server
// components and keep the back button. A segmented control: the active tab is a raised white
// pill on a lavender track. Scrolls sideways on narrow screens instead of clipping.

function TabList({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      data-slot="tab-list"
      className={cn(
        "flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-foreground/[0.05] p-1 [scrollbar-width:none]",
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
          ? "bg-card text-foreground shadow-[0_1px_2px_rgb(var(--shadow-rgb)/0.08),0_4px_12px_-6px_rgb(var(--shadow-rgb)/0.2)]"
          : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
        className
      )}
      {...props}
    >
      {children}
      {count !== undefined && (
        <span
          className={cn(
            "min-w-5 rounded-full px-1.5 text-center text-xs tabular-nums",
            active ? "bg-brand text-primary-foreground" : "bg-foreground/[0.07] text-muted-foreground"
          )}
        >
          {count}
        </span>
      )}
    </Link>
  )
}

export { TabList, TabLink }
