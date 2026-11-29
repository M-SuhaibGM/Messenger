"use client"
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react"
import toast from "react-hot-toast"
import { getErrorMessage, invitesApi, usersApi } from "@/lib/api"
import { getSocket } from "@/lib/socket"
import type { Contact, Invite } from "@/types/index"

interface ContactsContextValue {
    /** People in my invite list (accepted invites). Only these can be chatted with. */
    contacts: Contact[]
    /** Pending invites other people sent me. */
    received: Invite[]
    /** Every invite I sent (pending and accepted). */
    sent: Invite[]
    /** Number of invites waiting for my answer (shown as a badge). */
    pendingCount: number
    loading: boolean
    sendInvite: (email: string) => Promise<Invite>
    acceptInvite: (id: string) => Promise<void>
    removeInvite: (id: string) => Promise<void>
}

const ContactsContext = createContext<ContactsContextValue | null>(null)

export const useContacts = () => {
    const ctx = useContext(ContactsContext)
    if (!ctx) throw new Error("useContacts must be used inside <ContactsProvider>")
    return ctx
}

const EMPTY: Invite[] = []

/** Loads my invite list + invites once and keeps them live through socket events. */
export const ContactsProvider = ({ children }: { children: ReactNode }) => {
    const [contacts, setContacts] = useState<Contact[]>([])
    const [received, setReceived] = useState<Invite[]>(EMPTY)
    const [sent, setSent] = useState<Invite[]>(EMPTY)
    const [loading, setLoading] = useState(true)

    const load = useCallback(async () => {
        const [people, invites] = await Promise.all([usersApi.list(), invitesApi.list()])
        setContacts(people)
        setReceived(invites.received)
        setSent(invites.sent)
    }, [])

    useEffect(() => {
        load()
            .catch((error) => toast.error(getErrorMessage(error, "Could not load your invite list")))
            .finally(() => setLoading(false))
    }, [load])

    // Someone invited me / accepted / cancelled: reload. Also after a dropped connection (events may be missed).
    useEffect(() => {
        const socket = getSocket()
        if (!socket) return

        const refresh = () => void load().catch(() => undefined)
        const onNew = () => {
            toast("You have a new invite")
            refresh()
        }

        socket.on("invite:new", onNew)
        socket.on("invite:accepted", refresh)
        socket.on("invite:removed", refresh)
        socket.io.on("reconnect", refresh)
        return () => {
            socket.off("invite:new", onNew)
            socket.off("invite:accepted", refresh)
            socket.off("invite:removed", refresh)
            socket.io.off("reconnect", refresh)
        }
    }, [load])

    const sendInvite = useCallback(async (email: string) => {
        const invite = await invitesApi.send(email)
        await load()
        return invite
    }, [load])

    const acceptInvite = useCallback(async (id: string) => {
        await invitesApi.accept(id)
        await load()
    }, [load])

    const removeInvite = useCallback(async (id: string) => {
        await invitesApi.remove(id)
        await load()
    }, [load])

    const pending = useMemo(() => received.filter((invite) => invite.status === "PENDING"), [received])

    const value = useMemo(
        () => ({ contacts, received: pending, sent, pendingCount: pending.length, loading, sendInvite, acceptInvite, removeInvite }),
        [contacts, pending, sent, loading, sendInvite, acceptInvite, removeInvite],
    )

    return <ContactsContext.Provider value={value}>{children}</ContactsContext.Provider>
}
