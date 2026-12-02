"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import dynamic from "next/dynamic"
import toast from "react-hot-toast"
import { Camera, Check, Eraser, Loader2, LogOut, Pencil, Search, Share2, UserPlus, Users, X } from "lucide-react"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/context/AuthContext"
import useJump from "@/hooks/useJump"
import useT from "@/hooks/useT"
import { conversationsApi, getErrorMessage, uploadApi } from "@/lib/api"
import { formatDate } from "@/lib/dates"
import { isGroupAdmin, MAX_GROUP_DESCRIPTION, MAX_GROUP_NAME } from "@/lib/groups"
import type { Conversation, User } from "@/types/index"

const AddMembers = dynamic(() => import("./AddMembers"), { ssr: false, loading: () => <div className="h-full bg-white shadow-xl" /> })
const preloadAddMembers = () => void import("./AddMembers")

const MAX_PHOTO_BYTES = 5 * 1024 * 1024 // same limit as profile photos

interface Props {
    data: Conversation & { users: User[] }
    isClose: () => void
    onClear: () => void
}

type Result = { id: string; body: string; createdAt: string; senderId: string }

const ActionButton = ({ icon: Icon, label, onClick, active }: { icon: typeof Search; label: string; onClick: () => void; active?: boolean }) => (
    <button type="button" onClick={onClick} className="flex flex-col items-center gap-2 hover:opacity-75">
        <span className={`flex h-12 w-20 items-center justify-center rounded-full ${active ? "bg-sky-100 text-sky-700" : "bg-neutral-100 text-neutral-700"}`}>
            <Icon size={20} />
        </span>
        <span className="text-xs text-neutral-600">{label}</span>
    </button>
)

/** The drawer content of a group: photo, name, description, search, and the member list (the admin can edit and add people). */
const GroupInfo = ({ data, isClose, onClear }: Props) => {
    const t = useT()
    const { user: me } = useAuth()
    const jumpTo = useJump((s) => s.jumpTo)
    const admin = !!me && isGroupAdmin(data, me.id)

    const [editing, setEditing] = useState<"name" | "description" | null>(null)
    const [draft, setDraft] = useState("")
    const [saving, setSaving] = useState(false)
    const photoInput = useRef<HTMLInputElement>(null)

    const [searching, setSearching] = useState(false)
    const [query, setQuery] = useState("")
    const [results, setResults] = useState<Result[] | null>(null)

    const [memberSearch, setMemberSearch] = useState(false)
    const [memberQuery, setMemberQuery] = useState("")
    const [adding, setAdding] = useState(false)

    const [selectedId, setSelectedId] = useState<string | null>(null) // member whose admin actions are open
    const [confirm, setConfirm] = useState<"remove" | "leave" | null>(null)
    const [busy, setBusy] = useState(false)

    /** Runs a member action; the group change itself comes back through `conversation:update` / `conversation:remove`. */
    const run = async (action: Promise<unknown>, failed: string) => {
        setBusy(true)
        try {
            await action
            setSelectedId(null)
            setConfirm(null)
        } catch (error) {
            toast.error(getErrorMessage(error, failed))
        } finally {
            setBusy(false)
        }
    }

    const save = async (body: { name?: string; description?: string; image?: string | null }) => {
        setSaving(true)
        try {
            await conversationsApi.updateGroup(data.id, body) // the change comes back through `conversation:update`
            setEditing(null)
        } catch (error) {
            toast.error(getErrorMessage(error, t("group.updateFailed")))
        } finally {
            setSaving(false)
        }
    }

    const edit = (field: "name" | "description") => {
        setDraft((field === "name" ? data.name : data.description) ?? "")
        setEditing(field)
    }

    const onPickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const picked = e.target.files?.[0]
        e.target.value = ""
        if (!picked) return
        if (!picked.type.startsWith("image/")) return void toast.error(t("common.chooseImage"))
        if (picked.size > MAX_PHOTO_BYTES) return void toast.error(t("common.imageTooLarge"))
        setSaving(true)
        try {
            await conversationsApi.updateGroup(data.id, { image: await uploadApi.image(picked) })
        } catch (error) {
            toast.error(getErrorMessage(error, t("group.updateFailed")))
        } finally {
            setSaving(false)
        }
    }

    const share = async () => {
        const url = `${window.location.origin}/groups/${data.id}`
        try {
            if (navigator.share) await navigator.share({ title: data.name ?? "", url })
            else {
                await navigator.clipboard.writeText(url)
                toast.success(t("group.linkCopied"))
            }
        } catch (error) {
            if ((error as Error).name !== "AbortError") toast.error(t("group.shareFailed"))
        }
    }

    useEffect(() => {
        const q = query.trim()
        if (!q) return setResults(null)
        let stale = false
        const timer = setTimeout(() => {
            conversationsApi.search(data.id, q)
                .then((found) => !stale && setResults(found))
                .catch((error) => !stale && toast.error(getErrorMessage(error, t("group.searchFailed"))))
        }, 300)
        return () => {
            stale = true
            clearTimeout(timer)
        }
    }, [query, data.id, t])

    const members = useMemo(() => {
        const q = memberQuery.trim().toLowerCase().replace(/^@/, "")
        const all = [...data.users].sort((a, b) => Number(b.id === me?.id) - Number(a.id === me?.id)) // me first
        return q ? all.filter((u) => [u.name, u.username, u.email].some((field) => (field ?? "").toLowerCase().includes(q))) : all
    }, [data.users, memberQuery, me?.id])

    const nameOf = (id: string) => (id === me?.id ? t("group.you") : data.users.find((u) => u.id === id)?.name ?? "")

    if (adding) return <AddMembers groupId={data.id} memberIds={data.users.map((u) => u.id)} onBack={() => setAdding(false)} />

    return (
        <div className="flex h-full flex-col overflow-y-auto bg-white shadow-xl">
            <div className="flex items-center gap-4 px-4 py-4">
                <button type="button" onClick={isClose} className="rounded-full p-1 text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-sky-500">
                    <span className="sr-only">{t("drawer.close")}</span>
                    <X className="h-6 w-6" aria-hidden />
                </button>
                <h2 className="text-base font-medium text-gray-900">{t("group.info")}</h2>
            </div>

            <div className="flex flex-col items-center px-6 pb-2 pt-2">
                <div className="relative">
                    <Avatar className="h-40 w-40 bg-gray-100">
                        {data.image ? <AvatarImage src={data.image} alt={t("groups.photo")} className="object-cover" /> : (
                            <span className="flex h-full w-full items-center justify-center text-gray-400"><Users size={64} /></span>
                        )}
                    </Avatar>
                    {saving && editing === null && (
                        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white"><Loader2 className="h-6 w-6 animate-spin" /></span>
                    )}
                    {admin && (
                        <button
                            type="button"
                            onClick={() => photoInput.current?.click()}
                            aria-label={t("groups.photo")}
                            className="absolute bottom-1 end-1 flex h-10 w-10 items-center justify-center rounded-full bg-sky-600 text-white shadow transition hover:bg-sky-700"
                        >
                            <Camera size={18} />
                        </button>
                    )}
                    <input ref={photoInput} type="file" accept="image/*" hidden onChange={onPickPhoto} />
                </div>
                {admin && data.image && (
                    <button type="button" onClick={() => save({ image: null })} disabled={saving} className="mt-2 text-sm text-sky-600 hover:text-sky-700">{t("groups.photoRemove")}</button>
                )}

                {editing === "name" ? (
                    <form onSubmit={(e) => { e.preventDefault(); if (draft.trim()) save({ name: draft.trim() }) }} className="mt-4 flex w-full items-center gap-2">
                        <Input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={MAX_GROUP_NAME} aria-label={t("groups.name")} autoFocus />
                        <button type="submit" disabled={saving || !draft.trim()} aria-label={t("group.save")} className="rounded-full p-2 text-sky-600 hover:bg-gray-100 disabled:opacity-50"><Check size={20} /></button>
                        <button type="button" onClick={() => setEditing(null)} aria-label={t("common.cancel")} className="rounded-full p-2 text-gray-500 hover:bg-gray-100"><X size={20} /></button>
                    </form>
                ) : (
                    <div className="mt-4 flex w-full items-center justify-center gap-3">
                        <h3 className="min-w-0 break-words text-center text-2xl font-semibold text-gray-900">{data.name}</h3>
                        {admin && <button type="button" onClick={() => edit("name")} aria-label={t("group.editName")} className="rounded-full p-1 text-gray-700 hover:text-sky-600" title={t("group.editName")}><Pencil size={18} /></button>}
                    </div>
                )}
                <p className="mt-1 text-sm text-gray-500">{t("group.subtitle", { n: data.users.length })}</p>
            </div>

            <div className="flex justify-center gap-4 px-4 py-5">
                <ActionButton icon={Share2} label={t("group.share")} onClick={share} />
                <ActionButton icon={Search} label={t("group.search")} onClick={() => setSearching((open) => !open)} active={searching} />
                <ActionButton icon={Eraser} label={t("drawer.clear")} onClick={onClear} />
            </div>

            {searching && (
                <div className="px-6 pb-4">
                    <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("group.searchMessages")} aria-label={t("group.searchMessages")} autoComplete="off" autoFocus className="rounded-full bg-gray-100" />
                    {results && (
                        <ul className="mt-2 max-h-60 overflow-y-auto">
                            {results.map((r) => (
                                <li key={r.id}>
                                    <button type="button" onClick={() => { isClose(); jumpTo(r.id) }} className="w-full rounded-lg p-2 text-start hover:bg-gray-100">
                                        <span className="flex justify-between gap-2 text-xs text-gray-500">
                                            <span className="truncate">{nameOf(r.senderId)}</span>
                                            <span className="shrink-0">{formatDate(r.createdAt, "PP")}</span>
                                        </span>
                                        <span className="line-clamp-2 break-words text-sm text-gray-900">{r.body}</span>
                                    </button>
                                </li>
                            ))}
                            {results.length === 0 && <li className="py-3 text-center text-sm text-gray-500">{t("group.noResults")}</li>}
                        </ul>
                    )}
                </div>
            )}

            <div className="flex items-start justify-between gap-3 border-t px-6 py-4">
                {editing === "description" ? (
                    <form onSubmit={(e) => { e.preventDefault(); save({ description: draft.trim() }) }} className="w-full space-y-2">
                        <textarea
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            maxLength={MAX_GROUP_DESCRIPTION}
                            rows={3}
                            placeholder={t("groups.descriptionPh")}
                            aria-label={t("groups.description")}
                            autoFocus
                            className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
                        />
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setEditing(null)} className="rounded-full px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100">{t("common.cancel")}</button>
                            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50">
                                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                                {t("group.save")}
                            </button>
                        </div>
                    </form>
                ) : (
                    <>
                        {data.description ? (
                            <p className="min-w-0 whitespace-pre-wrap break-words text-sm text-gray-900">{data.description}</p>
                        ) : admin ? (
                            <button type="button" onClick={() => edit("description")} className="text-sm text-green-600 hover:text-green-700">{t("group.addDescription")}</button>
                        ) : null}
                        {admin && (
                            <button type="button" onClick={() => edit("description")} aria-label={t("group.editDescription")} className="shrink-0 rounded-full p-1 text-gray-700 hover:text-sky-600" title={t("group.editDescription")}><Pencil size={18} /></button>
                        )}
                    </>
                )}
            </div>

            <div className="border-t px-6 pb-6 pt-4">
                <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500">{t("chat.members", { n: data.users.length })}</p>
                    <button type="button" onClick={() => { setMemberSearch((open) => !open); setMemberQuery("") }} aria-label={t("group.searchMembers")} className="rounded-full p-1 text-gray-500 hover:text-gray-700"><Search size={20} /></button>
                </div>
                {memberSearch && (
                    <Input value={memberQuery} onChange={(e) => setMemberQuery(e.target.value)} placeholder={t("group.searchMembers")} aria-label={t("group.searchMembers")} autoComplete="off" autoFocus className="mt-2 rounded-full bg-gray-100" />
                )}
                <ul className="mt-2">
                    {admin && !memberSearch && (
                        <li>
                            <button type="button" onClick={() => setAdding(true)} onPointerEnter={preloadAddMembers} onPointerDown={preloadAddMembers} className="flex w-full items-center gap-4 rounded-lg py-2 text-start hover:bg-gray-100">
                                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-600 text-white"><UserPlus size={22} /></span>
                                <span className="text-sm font-medium text-gray-900">{t("group.addMember")}</span>
                            </button>
                        </li>
                    )}
                    {members.map((u) => {
                        const manageable = admin && u.id !== me?.id
                        const open = manageable && selectedId === u.id
                        const isAdmin = isGroupAdmin(data, u.id)
                        return (
                            <li key={u.id}>
                                <button
                                    type="button"
                                    disabled={!manageable}
                                    onClick={() => { setSelectedId(open ? null : u.id); setConfirm(null) }}
                                    aria-expanded={manageable ? open : undefined}
                                    className="flex w-full items-center gap-4 py-2 text-start disabled:cursor-default"
                                >
                                    <Avatar className="h-12 w-12">
                                        <AvatarImage src={u.image ?? "/user.png"} alt="" className="object-cover" />
                                    </Avatar>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-medium text-gray-900">{u.id === me?.id ? t("group.you") : u.name}</span>
                                        {(u.bio || u.username) && <span className="block truncate text-xs text-gray-500">{u.bio || `@${u.username}`}</span>}
                                    </span>
                                    {isAdmin && <span className="shrink-0 rounded bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">{t("group.admin")}</span>}
                                </button>
                                {open && (
                                    <div className="mb-2 ms-16 rounded-lg bg-gray-100 p-2">
                                        {confirm === "remove" ? (
                                            <>
                                                <p className="px-2 py-1 text-sm text-gray-900">{t("group.removeAsk", { name: u.name ?? "" })}</p>
                                                <div className="flex justify-end gap-2">
                                                    <button type="button" onClick={() => setConfirm(null)} className="rounded-full px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-200">{t("common.cancel")}</button>
                                                    <button type="button" disabled={busy} onClick={() => run(conversationsApi.removeMember(data.id, u.id), t("group.removeFailed"))} className="inline-flex items-center gap-2 rounded-full bg-red-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50">
                                                        {busy && <Loader2 className="h-3 w-3 animate-spin" />}
                                                        {t("group.remove")}
                                                    </button>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <button type="button" disabled={busy} onClick={() => run(conversationsApi.setAdmin(data.id, u.id, !isAdmin), t("group.adminFailed"))} className="block w-full rounded px-2 py-2 text-start text-sm text-gray-900 hover:bg-gray-200 disabled:opacity-50">
                                                    {isAdmin ? t("group.dismissAdmin") : t("group.makeAdmin")}
                                                </button>
                                                <button type="button" onClick={() => setConfirm("remove")} className="block w-full rounded px-2 py-2 text-start text-sm text-red-600 hover:bg-gray-200">{t("group.remove")}</button>
                                            </>
                                        )}
                                    </div>
                                )}
                            </li>
                        )
                    })}
                </ul>
                {confirm === "leave" ? (
                    <div className="mt-4 rounded-lg bg-gray-100 p-3">
                        <p className="text-sm text-gray-900">{t("group.leaveAsk")}</p>
                        <div className="mt-2 flex justify-end gap-2">
                            <button type="button" onClick={() => setConfirm(null)} className="rounded-full px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-200">{t("common.cancel")}</button>
                            <button type="button" disabled={busy} onClick={() => run(conversationsApi.leave(data.id), t("group.leaveFailed"))} className="inline-flex items-center gap-2 rounded-full bg-red-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50">
                                {busy && <Loader2 className="h-3 w-3 animate-spin" />}
                                {t("group.leaveBtn")}
                            </button>
                        </div>
                    </div>
                ) : (
                    <button type="button" onClick={() => { setConfirm("leave"); setSelectedId(null) }} className="mt-4 flex w-full items-center gap-4 rounded-lg py-2 text-start text-red-600 hover:bg-gray-100">
                        <span className="flex h-12 w-12 items-center justify-center"><LogOut size={22} /></span>
                        <span className="text-sm font-medium">{t("group.leave")}</span>
                    </button>
                )}
            </div>
        </div>
    )
}

export default GroupInfo
