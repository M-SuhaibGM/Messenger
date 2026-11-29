"use client"
import { useCallback, useState } from "react"
import toast from "react-hot-toast"
import { getErrorMessage } from "@/lib/api"

/** Runs an invite action (accept, decline, cancel, send again…) with a per-item busy flag and toasts. */
const useInviteAction = () => {
    const [busyId, setBusyId] = useState<string | null>(null)

    const run = useCallback(async (id: string, action: () => Promise<unknown>, success: string) => {
        setBusyId(id)
        try {
            await action()
            toast.success(success)
            return true
        } catch (error) {
            toast.error(getErrorMessage(error))
            return false
        } finally {
            setBusyId(null)
        }
    }, [])

    return { busyId, run }
}

export default useInviteAction
