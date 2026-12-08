"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

const EVERY_MS = 4000
const GIVE_UP_MS = 3 * 60_000 // a lesson takes under a minute; past this something's wrong and the section page has the retry

/**
 * Renders nothing: re-fetches the server-rendered page every few seconds while it's mounted, so the
 * dashboard notices when the background job finishes the lesson. Mount it only while a lesson is
 * being prepared; once the refreshed page says "ready" it unmounts and the polling stops.
 */
export default function RefreshWhilePreparing() {
    const router = useRouter()

    useEffect(() => {
        const started = Date.now()
        const timer = setInterval(() => {
            if (Date.now() - started > GIVE_UP_MS) return clearInterval(timer)
            if (document.visibilityState === "visible") router.refresh() // skip while the tab is in the background
        }, EVERY_MS)
        return () => clearInterval(timer)
    }, [router])

    return null
}
