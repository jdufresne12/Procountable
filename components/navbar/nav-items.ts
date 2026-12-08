import { LayoutDashboard, Layers } from "lucide-react"

// Plain module (no "use client"), so the server Navbar and the client links both get the real array.
// The app has few destinations (design doc, Version 2), so they live here, not in data.
export const NAV_ITEMS = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/your-plans", label: "Your plans", icon: Layers },
] as const
