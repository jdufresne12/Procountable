"use client"

import { useState } from "react"
import { Check, Monitor, Moon, Sun } from "lucide-react"
import { cn } from "cn"
import { THEME_COOKIE, parseTheme, type Theme } from "@/lib/theme"

const options: { id: Theme; label: string; hint: string; icon: typeof Sun }[] = [
    { id: "light", label: "Light", hint: "Bright and airy", icon: Sun },
    { id: "dark", label: "Dark", hint: "Easy on the eyes at night", icon: Moon },
    { id: "system", label: "System", hint: "Match your device", icon: Monitor },
]

function readCookie(): Theme {
    if (typeof document === "undefined") return "light"
    const match = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`))
    return parseTheme(match?.[1])
}

/** Save the choice (read by the root layout on the next request) and apply it right away. */
function saveAndApplyTheme(theme: Theme) {
    document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`
    applyTheme(theme)
}

function applyTheme(theme: Theme) {
    const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches)
    document.documentElement.classList.toggle("dark", dark)
}

// Shown as a page inside Clerk's account modal (avatar → Manage account → Appearance).
// Changes apply instantly and are saved in a cookie, so the next page load renders in that theme.
export default function AppearanceSettings() {
    const [theme, setTheme] = useState<Theme>(readCookie)

    function choose(next: Theme) {
        setTheme(next)
        saveAndApplyTheme(next)
    }

    return (
        <div className="flex flex-col gap-5 text-foreground">
            <div className="flex flex-col gap-1">
                <h1 className="font-heading text-xl font-bold tracking-tight">Appearance</h1>
                <p className="text-sm text-muted-foreground">Pick how Procountable looks. It changes right away.</p>
            </div>

            <fieldset className="grid gap-3 sm:grid-cols-3">
                <legend className="sr-only">Theme</legend>
                {options.map(({ id, label, hint, icon: Icon }) => {
                    const selected = theme === id
                    return (
                        <label
                            key={id}
                            className={cn(
                                "group relative flex cursor-pointer flex-col gap-3 rounded-2xl border-2 p-3 transition-[border-color,translate,scale] duration-150 ease-out active:scale-[0.98]",
                                selected ? "border-brand" : "border-border hover:border-border-strong"
                            )}
                        >
                            <input
                                type="radio"
                                name="theme"
                                value={id}
                                checked={selected}
                                onChange={() => choose(id)}
                                className="peer sr-only"
                            />
                            {/* Mini preview of the app in that theme */}
                            <span
                                aria-hidden="true"
                                className={cn(
                                    "flex h-16 flex-col gap-1.5 overflow-hidden rounded-xl p-2",
                                    id === "light" && "bg-preview-light",
                                    id === "dark" && "bg-preview-dark",
                                    id === "system" && "bg-[linear-gradient(135deg,var(--color-preview-light)_50%,var(--color-preview-dark)_50%)]"
                                )}
                            >
                                <span className="h-2 w-10 rounded-full bg-brand" />
                                <span className={cn("h-6 rounded-md", id === "dark" ? "bg-preview-dark-card" : "bg-white/90")} />
                            </span>
                            <span className="flex items-center gap-2 text-sm font-semibold">
                                <Icon className="size-4" aria-hidden="true" />
                                {label}
                                {selected && <Check className="ml-auto size-4 animate-pop-in text-brand" aria-hidden="true" />}
                            </span>
                            <span className="-mt-2 text-xs text-muted-foreground">{hint}</span>
                            <span className="pointer-events-none absolute inset-0 rounded-2xl peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring" />
                        </label>
                    )
                })}
            </fieldset>
        </div>
    )
}
