"use client"

import { useState, useTransition } from "react"

type Result = { ok: true } | { ok: false, error: string }

export function useAction() {
    const [pending, startTransition] = useTransition()
    const [error, setError] = useState<string | null>(null)

    function run(action: () => Promise<Result>) {
        setError(null)
        startTransition(async () => {
            const result = await action()
            if (!result.ok) setError(result.error)
        })
    }

    return { run, pending, error }
}