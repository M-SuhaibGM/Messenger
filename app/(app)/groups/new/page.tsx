"use client"
import { FormEvent, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import clsx from "clsx"
import toast from "react-hot-toast"
import { Camera, Check, Loader2, Search, X } from "lucide-react"
import { HiChevronLeft } from "react-icons/hi"
import Avataar from "@/components/ui/Avataar"
import { Input } from "@/components/ui/input"
import { useContacts } from "@/context/ContactsContext"
import { useConversations } from "@/context/ConversationsContext"
import useT from "@/hooks/useT"
import { conversationsApi, getErrorMessage, uploadApi } from "@/lib/api"
import { MAX_GROUP_DESCRIPTION, MAX_GROUP_NAME, MIN_GROUP_SIZE, MIN_OTHER_MEMBERS } from "@/lib/groups"

const MAX_PHOTO_BYTES = 5 * 1024 * 1024 // same limit as profile photos

/** Create a group from people in my invite list (accepted invites). Needs MIN_GROUP_SIZE people including me. */
const Page = () => {
    const router = useRouter()
    const t = useT()
    const { contacts } = useContacts()
    const { addConversation } = useConversations()
    const [step, setStep] = useState<"members" | "details">("members")
    const [name, setName] = useState("")
    const [description, setDescription] = useState("")
    const [query, setQuery] = useState("")
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const [submitting, setSubmitting] = useState(false)
    const [photo, setPhoto] = useState<File | null>(null) // optional group photo, uploaded when the group is created
    const photoInput = useRef<HTMLInputElement>(null)
    const photoUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo])
    useEffect(() => () => { if (photoUrl) URL.revokeObjectURL(photoUrl) }, [photoUrl])

    const onPickPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
        const picked = e.target.files?.[0]
        e.target.value = ""
        if (!picked) return
        if (!picked.type.startsWith("image/")) return void toast.error(t("common.chooseImage"))
        if (picked.size > MAX_PHOTO_BYTES) return void toast.error(t("common.imageTooLarge"))
        setPhoto(picked)
    }

    const selected = useMemo(
        () => selectedIds.map((id) => contacts.find((c) => c.id === id)).filter((c) => !!c),
        [selectedIds, contacts],
    )

    const results = useMemo(() => {
        const q = query.trim().toLowerCase().replace(/^@/, "")
        if (!q) return contacts
        return contacts.filter((c) =>
            [c.name, c.username, c.email].some((field) => (field ?? "").toLowerCase().includes(q)),
        )
    }, [contacts, query])

    const total = selected.length + 1 // + me
    const missing = MIN_GROUP_SIZE - total
    const nameOk = name.trim().length > 0
    const canNext = missing <= 0
    const canCreate = nameOk && canNext && !submitting

    const toggle = (id: string) =>
        setSelectedIds((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]))

    const hint = missing > 0
        ? t("groups.hintMore", { n: missing, min: MIN_GROUP_SIZE })
        : step === "details" && !nameOk
            ? t("groups.hintName")
            : t("groups.hintTotal", { n: total })

    const onSubmit = async (event: FormEvent) => {
        event.preventDefault()
        if (step !== "details" || !canCreate) return
        setSubmitting(true)
        try {
            const image = photo ? await uploadApi.image(photo) : undefined
            const group = await conversationsApi.createGroup({ name: name.trim(), description: description.trim() || undefined, image, members: selected.map((c) => c.id) })
            addConversation(group)
            toast.success(t("groups.created", { name: group.name ?? name.trim() }))
            router.push(`/groups/${group.id}`)
        } catch (error) {
            toast.error(getErrorMessage(error, t("groups.createFailed")))
            setSubmitting(false)
        }
    }

    return (
        <form onSubmit={onSubmit} className="flex h-full flex-col bg-white">
            <div className="flex items-center gap-3 border-b px-4 py-3 shadow-sm lg:px-6">
                <Link href="/groups" aria-label={t("groups.back")} className="text-sky-500 transition hover:text-sky-600 lg:hidden">
                    <HiChevronLeft size={32} className="rtl-flip" />
                </Link>
                <div>
                    <h1 className="text-lg font-semibold text-gray-900">{t("groups.new")}</h1>
                    <p className="text-xs text-gray-500">{step === "members" ? t("groups.newSub") : t("groups.detailsSub")}</p>
                </div>
            </div>

            {contacts.length < MIN_OTHER_MEMBERS ? (
                <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                    <p className="text-base font-medium text-gray-900">{t("groups.needPeople", { n: MIN_OTHER_MEMBERS })}</p>
                    <p className="mt-1 max-w-sm text-sm text-gray-500">
                        {t("groups.needPeopleDesc", { min: MIN_GROUP_SIZE })}
                    </p>
                    <Link
                        href="/invite"
                        className="mt-5 rounded-full bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700"
                    >
                        {t("people.inviteSomeone")}
                    </Link>
                </div>
            ) : (
                <>
                    <div className="min-h-0 flex-1 overflow-y-auto">
                        <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-5 lg:px-6">
                            {step === "members" ? (
                                <>
                                    <div>
                                        <p className="mb-1.5 text-sm font-medium text-gray-700">
                                            {t("groups.members")} <span className="font-normal text-gray-500">· {t("groups.membersCount", { n: selected.length })}</span>
                                        </p>
                                        {selected.length > 0 && (
                                            <ul className="mb-3 flex flex-wrap gap-2">
                                                {selected.map((c) => (
                                                    <li key={c.id} className="flex items-center gap-1 rounded-full bg-sky-50 py-1 ps-3 pe-1.5 text-sm text-sky-900">
                                                        {c.name}
                                                        <button
                                                            type="button"
                                                            onClick={() => toggle(c.id)}
                                                            aria-label={t("groups.remove", { name: c.name ?? "" })}
                                                            className="rounded-full p-0.5 text-sky-700 transition hover:bg-sky-100"
                                                        >
                                                            <X className="h-3.5 w-3.5" />
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                        <div className="relative">
                                            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
                                            <Input
                                                type="search"
                                                value={query}
                                                onChange={(e) => setQuery(e.target.value)}
                                                placeholder={t("groups.searchPeople")}
                                                aria-label={t("groups.searchPeople")}
                                                autoComplete="off"
                                                className="rounded-full bg-gray-100 ps-9"
                                            />
                                        </div>
                                    </div>

                                    <ul>
                                        {results.length === 0 ? (
                                            <li className="px-2 py-8 text-center text-sm text-gray-500">{t("people.noMatch", { q: query.trim() })}</li>
                                        ) : (
                                            results.map((c) => {
                                                const checked = selectedIds.includes(c.id)
                                                return (
                                                    <li key={c.id}>
                                                        <button
                                                            type="button"
                                                            role="checkbox"
                                                            aria-checked={checked}
                                                            onClick={() => toggle(c.id)}
                                                            className={clsx(
                                                                "flex w-full items-center gap-3 rounded-lg p-3 text-start transition hover:bg-neutral-100",
                                                                checked && "bg-neutral-100",
                                                            )}
                                                        >
                                                            <Avataar user={c} />
                                                            <div className="min-w-0 flex-1">
                                                                <p className="truncate text-sm font-medium text-gray-900">{c.name}</p>
                                                                <p className="truncate text-xs text-gray-500">{c.username ? `@${c.username}` : c.role || c.email}</p>
                                                            </div>
                                                            <span
                                                                aria-hidden
                                                                className={clsx(
                                                                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition",
                                                                    checked ? "border-sky-600 bg-sky-600 text-white" : "border-gray-300 bg-white",
                                                                )}
                                                            >
                                                                {checked && <Check className="h-3 w-3" strokeWidth={3} />}
                                                            </span>
                                                        </button>
                                                    </li>
                                                )
                                            })
                                        )}
                                    </ul>
                                </>
                            ) : (
                                <>
                                    <div className="flex flex-col items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => photoInput.current?.click()}
                                            aria-label={t("groups.photo")}
                                            className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-gray-500 transition hover:bg-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                                        >
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            {photoUrl ? <img src={photoUrl} alt="" className="h-full w-full object-cover" /> : <Camera className="h-8 w-8" />}
                                        </button>
                                        <input ref={photoInput} type="file" accept="image/*" hidden onChange={onPickPhoto} />
                                        {photo ? (
                                            <button type="button" onClick={() => setPhoto(null)} className="text-sm text-sky-600 hover:text-sky-700">{t("groups.photoRemove")}</button>
                                        ) : (
                                            <p className="text-sm text-gray-500">{t("groups.photoAdd")}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label htmlFor="group-name" className="mb-1.5 block text-sm font-medium text-gray-700">{t("groups.name")}</label>
                                        <Input
                                            id="group-name"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            maxLength={MAX_GROUP_NAME}
                                            placeholder={t("groups.namePh")}
                                            autoComplete="off"
                                            autoFocus
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="group-description" className="mb-1.5 block text-sm font-medium text-gray-700">{t("groups.description")}</label>
                                        <textarea
                                            id="group-description"
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            maxLength={MAX_GROUP_DESCRIPTION}
                                            rows={3}
                                            placeholder={t("groups.descriptionPh")}
                                            className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
                                        />
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t bg-white px-4 py-3 lg:px-6">
                        <p className={clsx("text-sm", canNext ? "text-gray-700" : "text-gray-500")} aria-live="polite">{hint}</p>
                        <div className="flex shrink-0 items-center gap-2">
                            {step === "details" && (
                                <button
                                    type="button"
                                    onClick={() => setStep("members")}
                                    disabled={submitting}
                                    className="rounded-full px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
                                >
                                    {t("groups.stepBack")}
                                </button>
                            )}
                            {step === "members" ? (
                                <button
                                    type="button"
                                    onClick={() => setStep("details")}
                                    disabled={!canNext}
                                    className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {t("groups.next")}
                                </button>
                            ) : (
                                <button
                                    type="submit"
                                    disabled={!canCreate}
                                    className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                                    {submitting ? t("groups.creating") : t("groups.createBtn")}
                                </button>
                            )}
                        </div>
                    </div>
                </>
            )}
        </form>
    )
}

export default Page
