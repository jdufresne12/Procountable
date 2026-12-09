// Light / dark / system theme. Plain module: used by the root layout (server) and the
// Appearance settings (client). The choice lives in a cookie so the server renders the right
// theme on the first frame; "system" is resolved by a tiny inline script before paint.

export const THEME_COOKIE = "theme"
export const THEMES = ["light", "dark", "system"] as const
export type Theme = (typeof THEMES)[number]

export function parseTheme(value: string | undefined): Theme {
    return THEMES.includes(value as Theme) ? (value as Theme) : "light" // design doc: light first
}

/** Runs in <head> before paint, only when the cookie says "system". */
export const systemThemeScript =
    "try{if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.classList.add('dark')}catch(e){}"
