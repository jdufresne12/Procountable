import { cookies } from "next/headers"
import Sidebar from "./Sidebar"
import { SIDEBAR_COOKIE } from "./constants"
import MobileNav from "./MobileNav"
import { getNavPlans } from "@/lib/server/plans"
import { lessonHref, planHref } from "@/lib/helpers"
import { dotClasses } from "@/lib/plan-colors"

export default async function Navbar() {
    const [navPlans, cookieStore] = await Promise.all([getNavPlans(), cookies()])

    const navTree: NavNode[] = [
        { title: "Dashboard", href: "/", icon: "dashboard" },
        {
            title: "Plans",
            href: "/your-plans",
            icon: "plans",
            children: navPlans
                .filter((r) => r.lifecycle === "active")
                .map((r) => ({
                    title: r.name,
                    href: planHref(r.id),
                    dotClass: dotClasses[r.color],
                    children: r.sections.map((s) => ({
                        title: `${s.number}. ${s.title}`,
                        href: lessonHref(r.id, s.number),
                        status: s.status,
                    })),
                })),
        },
    ]

    return (
        <>
            <Sidebar navTree={navTree} initialCollapsed={cookieStore.get(SIDEBAR_COOKIE)?.value === "1"} />
            <MobileNav navTree={navTree} />
        </>
    )
}
