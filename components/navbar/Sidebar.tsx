"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { PanelLeftClose, PanelLeftOpen } from "lucide-react"
import NavLinks from "./Navlinks"
import SidebarFooter from "./SidebarFooter"
import { SIDEBAR_COOKIE } from "./constants"

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"

// Desktop only (md and up). The server reads the cookie, so the first paint is already in the right state.
export default function Sidebar({ navTree, initialCollapsed }: { navTree: NavNode[]; initialCollapsed: boolean }) {
    const [collapsed, setCollapsed] = useState(initialCollapsed)

    function toggle() {
        const next = !collapsed
        setCollapsed(next)
        document.cookie = `${SIDEBAR_COOKIE}=${next ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`
    }

    const toggleButton = (
        <button
            type="button"
            onClick={toggle}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 ${focusRing}`}
        >
            {collapsed ? <PanelLeftOpen className="size-4.5" aria-hidden="true" /> : <PanelLeftClose className="size-4.5" aria-hidden="true" />}
        </button>
    )

    return (
        <aside
            aria-label="Sidebar"
            className={`sticky top-0 hidden h-screen shrink-0 flex-col gap-6 border-r border-slate-200/80 bg-white py-5 transition-[width] duration-200 md:flex ${collapsed ? "w-16 items-center px-2" : "w-70 px-3"}`}
        >
            {collapsed ? (
                <div className="flex flex-col items-center gap-3">
                    <Link href="/" aria-label="Procountable home" className={`flex rounded-xl ${focusRing}`}>
                        <Image src="/logo-mark.svg" alt="" width={36} height={36} priority className="size-9" />
                    </Link>
                    {toggleButton}
                </div>
            ) : (
                <div className="flex items-center justify-between gap-2">
                    <Link href="/" aria-label="Procountable home" className={`flex shrink-0 items-center rounded-xl px-2 ${focusRing}`}>
                        <Image src="/logo-full.svg" alt="" width={162} height={36} priority className="h-9 w-auto" />
                    </Link>
                    {toggleButton}
                </div>
            )}

            <nav aria-label="Main" className="-mx-1 flex-1 overflow-y-auto px-1">
                <NavLinks navTree={navTree} collapsed={collapsed} />
            </nav>

            <SidebarFooter collapsed={collapsed} />
        </aside>
    )
}
