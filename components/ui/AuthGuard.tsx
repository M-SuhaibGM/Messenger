"use client"
import { ReactNode, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import LoadingModel from "./LoadingModel"

/** Replaces the old NextAuth middleware: only renders children for signed-in users. */
const AuthGuard = ({ children }: { children: ReactNode }) => {
    const { status } = useAuth()
    const router = useRouter()

    useEffect(() => {
        if (status === "unauthenticated") router.replace("/")
    }, [status, router])

    if (status !== "authenticated") return <LoadingModel />
    return <>{children}</>
}

export default AuthGuard
