"use client"
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import clsx from "clsx"
import { Loader2, Search } from "lucide-react"
import DrawerToggle from "@/components/shell/DrawerToggle"
import { Input } from "@/components/ui/input"
import { useContacts } from "@/context/ContactsContext"
import useInviteAction from "@/hooks/useInviteAction"
import useT from "@/hooks/useT"
import type { Key } from "@/lib/i18n"
import { usersApi } from "@/lib/api"
import { ago, personOf, toEntries, type InviteEntry } from "@/lib/invites"
import { EMAIL_RE } from "@/lib/validation"
import type { UserSearchResult } from "@/types/index"
import InviteRow, { outlineBtn, primaryBtn, StatusChip } from "./InviteRow"

type Tab = "pending" | "accepted" | "declined"

const TABS: { id: Tab; label: Key }[] = [
    { id: "pending", label: "inv.tab.pending" },
    { id: "accepted", label: "inv.tab.accepted" },
    { id: "declined", label: "inv.tab.declined" },
]

const STATUS_OF: Record<Tab, "PENDING" | "ACCEPTED" | "DECLINED"> = {
    pending: "PENDING",
    accepted: "ACCEPTED",
    declined: "DECLINED",
}

const EMPTY_TEXT: Record<Tab, Key> = {
    pending: "inv.empty.pending",
    accepted: "inv.empty.accepted",
    declined: "inv.empty.declined",
}

/** Invite sidebar: find people by username, then follow every invite (pending, accepted, declined). */
const InviteList = () => {
    const t = useT()
    const { received, sent, sendInvite, acceptInvite, declineInvite, cancelInvite } = useContacts()
    const { busyId, run } = useInviteAction()
    const [query, setQuery] = useState("")
    const [tab, setTab] = useState<Tab>("pending")

    const entries = useMemo(() => toEntries(received, sent), [received, sent])
    const counts = useMemo(
        () => ({
            pending: entries.filter((e) => e.invite.status === "PENDING").length,
            accepted: entries.filter((e) => e.invite.status === "ACCEPTED").length,
            declined: entries.filter((e) => e.invite.status === "DECLINED").length,
        }),
        [entries],
    )
    const visible = entries.filter((e) => e.invite.status === STATUS_OF[tab])
    const incomingPending = tab === "pending" ? visible.filter((e) => e.incoming) : []
    const outgoingPending = tab === "pending" ? visible.filter((e) => !e.incoming) : []

    const searching = query.trim().replace(/^@/, "").length > 0

    const renderEntry = ({ invite, incoming }: InviteEntry) => {
        const person = personOf(invite)
        const busy = busyId === invite.id
        const link = person.userId ? `/users/${person.userId}` : null

        if (invite.status === "PENDING" && incoming) {
            return (
                <InviteRow key={invite.id} {...person} detail={t("inv.wantsToChat", { when: ago(invite.createdAt) })}>
                    <button type="button" disabled={busy} className={primaryBtn} onClick={() => run(invite.id, () => acceptInvite(invite.id), t("inv.toast.accepted"))}>{t("inv.accept")}</button>
                    <button type="button" disabled={busy} className={outlineBtn} onClick={() => run(invite.id, () => declineInvite(invite.id), t("inv.toast.declined"))}>{t("inv.decline")}</button>
                </InviteRow>
            )
        }
        if (invite.status === "PENDING") {
            return (
                <InviteRow key={invite.id} {...person} detail={`${person.userId ? "" : `${person.email} · `}${t("inv.sentWhen", { when: ago(invite.createdAt) })}`}>
                    <button type="button" disabled={busy} className={outlineBtn} onClick={() => run(invite.id, () => cancelInvite(invite.id), t("inv.toast.cancelled"))}>{t("inv.cancel")}</button>
                </InviteRow>
            )
        }
        if (invite.status === "ACCEPTED") {
            return (
                <InviteRow key={invite.id} {...person} detail={t("inv.connected", { when: ago(invite.acceptedAt ?? invite.createdAt) })}>
                    {link ? <Link href={link} className={primaryBtn}>{t("inv.message")}</Link> : <StatusChip tone="green">{t("inv.chipAccepted")}</StatusChip>}
                </InviteRow>
            )
        }
        // DECLINED
        const when = ago(invite.declinedAt ?? invite.createdAt)
        return incoming ? (
            <InviteRow key={invite.id} {...person} detail={t("inv.youDeclined", { when })}>
                <button type="button" disabled={busy} className={outlineBtn} onClick={() => run(invite.id, () => acceptInvite(invite.id), t("inv.toast.accepted"))}>{t("inv.accept")}</button>
            </InviteRow>
        ) : (
            <InviteRow key={invite.id} {...person} detail={t("inv.declinedYours", { when })}>
                <button
                    type="button"
                    disabled={busy}
                    className={outlineBtn}
                    onClick={() => run(invite.id, () => sendInvite({ email: invite.email }), t("inv.toast.sentAgain"))}
                >
                    {t("inv.inviteAgain")}
                </button>
            </InviteRow>
        )
    }

    return (
        <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 px-5 py-4">
                <div className="text-2xl font-semibold text-neutral-800">{t("inv.list.title")}</div>
                <DrawerToggle />
            </div>

            <div className="px-5 pb-3">
                <div className="relative">
                    <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
                    <Input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t("inv.searchPh")}
                        aria-label={t("inv.searchAria")}
                        autoComplete="off"
                        className="rounded-full bg-gray-100 ps-9"
                    />
                </div>
            </div>

            {searching ? (
                <SearchResults query={query} />
            ) : (
                <>
                    <div role="tablist" aria-label={t("inv.statusAria")} className="mx-5 mb-2 flex gap-1 rounded-full bg-gray-100 p-1">
                        {TABS.map(({ id, label }) => (
                            <button
                                key={id}
                                type="button"
                                role="tab"
                                aria-selected={tab === id}
                                onClick={() => setTab(id)}
                                className={clsx(
                                    "flex-1 rounded-full px-2 py-1.5 text-xs font-semibold transition",
                                    tab === id ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900",
                                )}
                            >
                                {t(label)}
                                <span className={clsx("ms-1", id === "pending" && counts.pending > 0 && tab !== id ? "text-red-500" : "text-gray-400")}>
                                    {counts[id]}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto px-5 pb-20 lg:pb-4">
                        {visible.length === 0 ? (
                            <p className="px-2 py-10 text-center text-sm text-gray-500">{t(EMPTY_TEXT[tab])}</p>
                        ) : tab === "pending" ? (
                            <>
                                <Section title={t("inv.received")} count={incomingPending.length}>{incomingPending.map(renderEntry)}</Section>
                                <Section title={t("inv.sentSection")} count={outgoingPending.length}>{outgoingPending.map(renderEntry)}</Section>
                            </>
                        ) : (
                            <ul>{visible.map(renderEntry)}</ul>
                        )}
                    </div>
                </>
            )}
        </div>
    )
}

const Section = ({ title, count, children }: { title: string; count: number; children: React.ReactNode }) =>
    count === 0 ? null : (
        <section className="mb-2">
            <h3 className="px-1 pb-1 pt-2 text-xs font-semibold text-gray-500">{title} · {count}</h3>
            <ul>{children}</ul>
        </section>
    )

/** Live username search (debounced). Typing an email offers to invite that address instead. */
const SearchResults = ({ query }: { query: string }) => {
    const t = useT()
    const { received, sendInvite, acceptInvite } = useContacts()
    const { busyId, run } = useInviteAction()
    const [state, setState] = useState<{ q: string; results: UserSearchResult[]; failed: boolean } | null>(null)

    const q = query.trim().toLowerCase().replace(/^@/, "")
    const isEmail = EMAIL_RE.test(q)
    const tooShort = q.length < 2

    useEffect(() => {
        if (isEmail || tooShort) return
        const controller = new AbortController()
        const timer = setTimeout(() => {
            usersApi.search(q, controller.signal)
                .then((results) => setState({ q, results, failed: false }))
                .catch(() => { if (!controller.signal.aborted) setState({ q, results: [], failed: true }) })
        }, 300)
        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [q, isEmail, tooShort])

    const setRelation = (id: string, relation: UserSearchResult["relation"]) =>
        setState((s) => s && { ...s, results: s.results.map((r) => (r.id === id ? { ...r, relation } : r)) })

    const invite = async (user: UserSearchResult) => {
        if (await run(user.id, () => sendInvite({ username: user.username }), t("inv.toast.sentToUser", { username: user.username }))) setRelation(user.id, "invited")
    }
    const accept = async (user: UserSearchResult) => {
        const incoming = received.find((i) => i.user?.id === user.id && i.status !== "ACCEPTED")
        if (incoming && (await run(user.id, () => acceptInvite(incoming.id), t("inv.toast.accepted")))) setRelation(user.id, "connected")
    }

    const loading = !isEmail && !tooShort && state?.q !== q

    return (
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-20 lg:pb-4" aria-live="polite">
            {isEmail ? (
                <ul>
                    <InviteRow name={q} detail={t("inv.byEmail")}>
                        <button
                            type="button"
                            disabled={busyId === q}
                            className={primaryBtn}
                            onClick={() => run(q, () => sendInvite({ email: q }), t("inv.toast.sentToEmail", { email: q }))}
                        >
                            {t("inv.invite")}
                        </button>
                    </InviteRow>
                </ul>
            ) : tooShort ? (
                <p className="px-2 py-10 text-center text-sm text-gray-500">{t("inv.tooShort")}</p>
            ) : loading ? (
                <div className="flex justify-center py-10 text-gray-400"><Loader2 className="h-5 w-5 animate-spin" aria-label={t("inv.searching")} /></div>
            ) : state?.failed ? (
                <p className="px-2 py-10 text-center text-sm text-red-600">{t("inv.searchFailed")}</p>
            ) : state && state.results.length === 0 ? (
                <p className="px-2 py-10 text-center text-sm text-gray-500">{t("inv.noUsername", { q })}</p>
            ) : (
                <ul>
                    {state?.results.map((user) => (
                        <InviteRow key={user.id} name={user.name || user.username} username={user.username} image={user.image} detail={user.role ?? undefined}>
                            {user.relation === "none" && <button type="button" disabled={busyId === user.id} className={primaryBtn} onClick={() => invite(user)}>{t("inv.invite")}</button>}
                            {user.relation === "declined_by_them" && <button type="button" disabled={busyId === user.id} className={outlineBtn} onClick={() => invite(user)}>{t("inv.inviteAgain")}</button>}
                            {user.relation === "invited" && <StatusChip tone="amber">{t("inv.chipPending")}</StatusChip>}
                            {(user.relation === "invited_you" || user.relation === "declined_you") && (
                                <button type="button" disabled={busyId === user.id} className={primaryBtn} onClick={() => accept(user)}>{t("inv.accept")}</button>
                            )}
                            {user.relation === "connected" && <Link href={`/users/${user.id}`} className={primaryBtn}>{t("inv.message")}</Link>}
                        </InviteRow>
                    ))}
                </ul>
            )}
        </div>
    )
}

export default InviteList
