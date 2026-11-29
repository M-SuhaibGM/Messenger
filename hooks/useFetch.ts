"use client"
import { DependencyList, useEffect, useState } from "react"

/** Tiny data-loading hook: runs `fetcher` on mount / when deps change and ignores stale results. */
const useFetch = <T,>(fetcher: () => Promise<T>, deps: DependencyList = []) => {
    const [data, setData] = useState<T | null>(null)
    const [error, setError] = useState<unknown>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let cancelled = false
        setLoading(true)
        setError(null)
        fetcher()
            .then((result) => { if (!cancelled) setData(result) })
            .catch((err) => { if (!cancelled) setError(err) })
            .finally(() => { if (!cancelled) setLoading(false) })
        return () => { cancelled = true }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps)

    return { data, setData, error, loading }
}

export default useFetch
