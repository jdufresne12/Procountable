"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Plus } from "lucide-react"
import { cn } from "cn"
import { NAV_ITEMS } from "./nav-items"

const NEW_PLAN = "/your-plans/new"

function isActive(pathname: string, href: string) {
    if (href === "/") return pathname === "/"
    if (href === "/your-plans") return pathname.startsWith("/your-plans") && !pathname.startsWith(NEW_PLAN)
    return pathname === href || pathname.startsWith(`${href}/`)
}

const focusRing = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

/** Desktop top-bar link. The active one gets a violet bar on the header's bottom edge. */
export function TopNavLink({ href, label }: { href: string; label: string }) {
    const active = isActive(usePathname(), href)
    return (
        <Link
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
                "relative flex h-11 items-center rounded-xl px-3.5 text-[15px] font-semibold transition-colors duration-150",
                focusRing,
                active ? "text-foreground" : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
            )}
        >
            {label}
            {active && (
                <span aria-hidden="true" className="absolute inset-x-3.5 -bottom-[11px] h-[3px] rounded-full bg-brand" />
            )}
        </Link>
    )
}

/** Mobile bottom tab bar: Dashboard, New plan (centre, raised), Your plans. */
export function BottomTabs() {
    const pathname = usePathname()
    const [dashboard, plans] = NAV_ITEMS
    const newActive = pathname.startsWith(NEW_PLAN)

    return (
        <nav
            aria-label="Main"
            data-bottom-nav
            className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden"
        >
            <ul className="mx-auto grid h-16 max-w-md grid-cols-3 items-center px-2">
                {[dashboard, null, plans].map((item) => {
                    if (!item)
                        return (
                            <li key="new" className="flex justify-center">
                                <Link
                                    href={NEW_PLAN}
                                    aria-label="New plan"
                                    aria-current={newActive ? "page" : undefined}
                                    className={cn(
                                        "flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-pop transition-transform duration-150 ease-out active:scale-95",
                                        focusRing
                                    )}
                                >
                                    <Plus className="size-6" strokeWidth={2.5} aria-hidden="true" />
                                </Link>
                            </li>
                        )
                    const active = isActive(pathname, item.href)
                    const Icon = item.icon
                    return (
                        <li key={item.href} className="flex justify-center">
                            <Link
                                href={item.href}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    "flex h-12 min-w-20 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors duration-150",
                                    focusRing,
                                    active ? "text-brand-ink" : "text-muted-foreground"
                                )}
                            >
                                <Icon className="size-5.5" strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
                                {item.label}
                            </Link>
                        </li>
                    )
                })}
            </ul>
        </nav>
    )
}
