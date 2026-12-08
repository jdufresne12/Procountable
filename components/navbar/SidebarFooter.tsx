"use client"

import { SignOutButton, useUser } from "@clerk/nextjs"
import { LogOut } from "lucide-react"

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"

export default function SidebarFooter({ collapsed = false }: { collapsed?: boolean }) {
    const { user } = useUser()
    const name = user?.fullName ?? user?.username ?? "Your account"

    return (
        <div className={`flex flex-col gap-1 ${collapsed ? "items-center" : ""}`}>
            {user &&
                (collapsed ? (
                    // eslint-disable-next-line @next/next/no-img-element -- Clerk-hosted avatar; next/image would need its domain configured
                    <img src={user.imageUrl} alt={name} title={name} className="mb-1.5 size-9 rounded-full object-cover" />
                ) : (
                    <div className="mb-1.5 flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element -- Clerk-hosted avatar */}
                        <img src={user.imageUrl} alt="" className="size-9 shrink-0 rounded-full object-cover" />
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">{name}</p>
                            <p className="truncate text-xs text-slate-500">{user.primaryEmailAddress?.emailAddress}</p>
                        </div>
                    </div>
                ))}

            <hr className={`my-1.5 border-slate-200 ${collapsed ? "w-8" : ""}`} />

            {/* Redirects to afterSignOutUrl set on <ClerkProvider> */}
            <SignOutButton>
                <button
                    type="button"
                    title={collapsed ? "Sign out" : undefined}
                    aria-label={collapsed ? "Sign out" : undefined}
                    className={`flex h-11 items-center rounded-xl text-left text-[15px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 ${focusRing} ${collapsed ? "w-11 justify-center" : "w-full gap-3 px-3"}`}
                >
                    <LogOut className="size-4.5 shrink-0" aria-hidden="true" />
                    {!collapsed && "Sign out"}
                </button>
            </SignOutButton>
        </div>
    )
}
