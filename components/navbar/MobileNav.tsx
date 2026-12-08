"use client"

import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { Menu, X } from "lucide-react"
import NavLinks from "./Navlinks"
import SidebarFooter from "./SidebarFooter"

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
const iconButton = `flex size-11 items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-slate-100 ${focusRing}`

// Below md: a top bar with a menu button that opens the full nav in a drawer.
// <dialog> with showModal() gives focus trapping, Escape to close and a backdrop for free.
export default function MobileNav({ navTree }: { navTree: NavNode[] }) {
    const dialogRef = useRef<HTMLDialogElement>(null)
    const pathname = usePathname()

    // Close after navigating (covers back/forward too)
    useEffect(() => {
        dialogRef.current?.close()
    }, [pathname])

    function onDialogClick(e: React.MouseEvent<HTMLDialogElement>) {
        const target = e.target as HTMLElement
        // The dialog element itself is only hit on the backdrop; links and marked buttons close it too
        if (target === e.currentTarget || target.closest("a, [data-close-drawer]")) e.currentTarget.close()
    }

    return (
        <>
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur md:hidden">
                <Link href="/" aria-label="Procountable home" className={`flex rounded-xl ${focusRing}`}>
                    <Image src="/logo-full.svg" alt="" width={144} height={32} priority className="h-8 w-auto" />
                </Link>
                <button type="button" onClick={() => dialogRef.current?.showModal()} aria-label="Open menu" className={iconButton}>
                    <Menu className="size-5" aria-hidden="true" />
                </button>
            </header>

            <dialog
                ref={dialogRef}
                onClick={onDialogClick}
                aria-label="Menu"
                className="m-0 h-dvh max-h-none w-80 max-w-[85vw] bg-white p-0 backdrop:bg-slate-950/40 open:flex md:hidden"
            >
                <div className="flex w-full flex-col gap-6 px-3 py-4">
                    <div className="flex items-center justify-between gap-2">
                        <Image src="/logo-full.svg" alt="" width={144} height={32} className="ml-2 h-8 w-auto" />
                        <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close menu" className={iconButton}>
                            <X className="size-5" aria-hidden="true" />
                        </button>
                    </div>

                    <nav aria-label="Main" className="-mx-1 flex-1 overflow-y-auto px-1">
                        <NavLinks navTree={navTree} />
                    </nav>

                    <SidebarFooter />
                </div>
            </dialog>
        </>
    )
}
