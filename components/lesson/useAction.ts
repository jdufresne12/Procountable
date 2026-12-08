"use client"

import { useState, useTransition } from "react"

type Result = { ok: true } | { ok: false, error: string }

export function useAction() {
    const [pending, startTransition] = useTransition()
    const [error, setError] = useState<string | null>(null)

    // onSuccess runs only when the action returns { ok: true }, e.g. to navigate away
    function run(action: () => Promise<Result>, onSuccess?: () => void) {
        setError(null)
        startTransition(async () => {
            const result = await action()
            if (!result.ok) setError(result.error)
            else onSuccess?.()
        })
    }

    return { run, pending, error }
}