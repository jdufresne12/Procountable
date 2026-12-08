import Link from "next/link"
import Image from "next/image"
import { UserButton } from "@clerk/nextjs"
import { Plus } from "lucide-react"
import { cn } from "cn"
import { getStreak } from "@/lib/server/streak"
import { buttonVariants } from "@/components/ui/button"
import { BottomTabs, TopNavLink } from "./NavLink"
import { NAV_ITEMS } from "./nav-items"
import StreakBadge from "./StreakBadge"

const focusRing = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

// Version 2 navigation (design doc section 6): a top bar on every size, plus a bottom tab bar
// on phones. The avatar menu is Clerk's UserButton (Manage account, Sign out).
export default async function Navbar() {
    const streak = await getStreak()

    return (
        <>
            <header className="sticky top-0 z-40 border-b border-border bg-card/85 backdrop-blur-lg">
                <div className="page flex h-16 items-center gap-2">
                    <Link href="/" aria-label="Procountable home" className={`mr-3 flex shrink-0 rounded-xl ${focusRing}`}>
                        <Image src="/logo-full.svg" alt="" width={144} height={32} priority className="h-8 w-auto" />
                    </Link>

                    <nav aria-label="Main" className="hidden md:block">
                        <ul className="flex items-center gap-1">
                            {NAV_ITEMS.map((item) => (
                                <li key={item.href}>
                                    <TopNavLink href={item.href} label={item.label} />
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <div className="ml-auto flex items-center gap-2 sm:gap-3">
                        {streak && <StreakBadge count={streak.count} doneToday={streak.doneToday} />}
                        <Link href="/your-plans/new" className={cn(buttonVariants({ size: "sm" }), "hidden md:inline-flex")}>
                            <Plus strokeWidth={2.5} aria-hidden="true" />
                            New plan
                        </Link>
                        {/* 44px hit area around Clerk's 36px avatar */}
                        <div className="flex size-11 items-center justify-center">
                            <UserButton appearance={{ elements: { avatarBox: "size-9" } }} />
                        </div>
                    </div>
                </div>
            </header>

            <BottomTabs />
        </>
    )
}
