"use client"
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react"
import toast from "react-hot-toast"
import { getErrorMessage, invitesApi, usersApi } from "@/lib/api"
import { getSocket } from "@/lib/socket"
import { t } from "@/lib/i18n"
import type { Contact, Invite, InviteTarget } from "@/types/index"

interface ContactsContextValue {
    /** People in my invite list (accepted invites). Only these can be chatted with. */
    contacts: Contact[]
    /** Every invite other people sent me, whatever its status (pending, accepted, declined). */
    received: Invite[]
    /** Every invite I sent, whatever its status. */
    sent: Invite[]
    /** Number of received invites waiting for my answer (shown as a badge). */
    pendingCount: number
    loading: boolean
    sendInvite: (target: InviteTarget) => Promise<Invite>
    /** Accept a received invite (also works on one I declined earlier). */
    acceptInvite: (id: string) => Promise<void>
    /** Decline a received pending invite. It stays in the list as "declined". */
    declineInvite: (id: string) => Promise<void>
    /** Cancel a pending invite I sent. */
    cancelInvite: (id: string) => Promise<void>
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
            .catch((error) => toast.error(getErrorMessage(error, t("ctx.inviteListFailed"))))
            .finally(() => setLoading(false))
    }, [load])

    // Someone invited me / accepted / cancelled: reload. Also after a dropped connection (events may be missed).
    useEffect(() => {
        const socket = getSocket()
        if (!socket) return

        const refresh = () => void load().catch(() => undefined)
        const onNew = () => {
            toast(t("ctx.newInvite"))
            refresh()
        }

        socket.on("invite:new", onNew)
        socket.on("invite:accepted", refresh)
        socket.on("invite:declined", refresh)
        socket.on("invite:removed", refresh)
        socket.io.on("reconnect", refresh)
        return () => {
            socket.off("invite:new", onNew)
            socket.off("invite:accepted", refresh)
            socket.off("invite:declined", refresh)
            socket.off("invite:removed", refresh)
            socket.io.off("reconnect", refresh)
        }
    }, [load])

    const sendInvite = useCallback(async (target: InviteTarget) => {
        const invite = await invitesApi.send(target)
        await load()
        return invite
    }, [load])

    const acceptInvite = useCallback(async (id: string) => {
        await invitesApi.accept(id)
        await load()
    }, [load])

    // Decline and cancel are the same endpoint: the server decides by who is asking.
    const dropInvite = useCallback(async (id: string) => {
        await invitesApi.remove(id)
        await load()
    }, [load])

    const pendingCount = useMemo(() => received.filter((invite) => invite.status === "PENDING").length, [received])

    const value = useMemo(
        () => ({
            contacts, received, sent, pendingCount, loading,
            sendInvite, acceptInvite, declineInvite: dropInvite, cancelInvite: dropInvite,
        }),
        [contacts, received, sent, pendingCount, loading, sendInvite, acceptInvite, dropInvite],
    )

    return <ContactsContext.Provider value={value}>{children}</ContactsContext.Provider>
}
