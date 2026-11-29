"use client"
import { useEffect, useRef, useState } from "react"
import toast from "react-hot-toast"
import { HiArrowLeftOnRectangle, HiCamera, HiTrash } from "react-icons/hi2"
import { Check, Loader2, X } from "lucide-react"
import ProfileSkeleton from "@/components/skeletons/ProfileSkeleton"
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/context/AuthContext"
import useT from "@/hooks/useT"
import { getErrorMessage, uploadApi, usersApi } from "@/lib/api"
import { formatDate } from "@/lib/dates"
import { cn } from "@/lib/utils"

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const USERNAME_RE = /^[a-z0-9][a-z0-9_.]{1,28}[a-z0-9]$/
const PHONE_RE = /^\+?[0-9][0-9\s\-().]{5,19}$/

const BIO_MAX = 140
/** Same cleanup as the server: one line, control characters/line breaks become spaces, runs of spaces collapse. */
const cleanBio = (v: string) => v.replace(/[\u0000-\u001F\u007F]+/g, " ").replace(/\s+/g, " ").trim()
const countChars = (v: string) => Array.from(v).length

type UsernameState = { status: "idle" | "checking" | "ok" | "error"; message?: string }

const ProfilePage = () => {
    const t = useT()
    const { user, setUser, logout } = useAuth()
    const fileRef = useRef<HTMLInputElement>(null)
    const [name, setName] = useState(user?.name ?? "")
    const [username, setUsername] = useState(user?.username ?? "")
    const [role, setRole] = useState(user?.role ?? "")
    const [bio, setBio] = useState(user?.bio ?? "")
    const [phone, setPhone] = useState(user?.phone ?? "")
    const [preview, setPreview] = useState<string | null>(null)
    const [uploading, setUploading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [usernameState, setUsernameState] = useState<UsernameState>({ status: "idle" })
    const [confirm, setConfirm] = useState<"logout" | "delete" | null>(null)
    const [deleting, setDeleting] = useState(false)

    const currentUsername = user?.username ?? ""
    const cleanUsername = username.trim().toLowerCase()

    // Debounced "is this username free?" check against the server.
    useEffect(() => {
        if (!cleanUsername || cleanUsername === currentUsername) return setUsernameState({ status: "idle" })
        if (!USERNAME_RE.test(cleanUsername)) {
            return setUsernameState({ status: "error", message: t("profile.usernameInvalid") })
        }
        setUsernameState({ status: "checking" })
        let cancelled = false
        const timer = setTimeout(() => {
            usersApi.usernameAvailable(cleanUsername)
                .then((res) => {
                    if (!cancelled) setUsernameState(res.available ? { status: "ok", message: t("profile.usernameAvailable") } : { status: "error", message: res.reason })
                })
                .catch(() => { if (!cancelled) setUsernameState({ status: "idle" }) })
        }, 400)
        return () => {
            cancelled = true
            clearTimeout(timer)
        }
    }, [cleanUsername, currentUsername, t])

    if (!user) return <ProfileSkeleton />

    const phoneError = phone.trim() && !PHONE_RE.test(phone.trim()) ? t("profile.phoneInvalid") : null
    const bioLength = countChars(cleanBio(bio))
    const bioError = bioLength > BIO_MAX ? t("profile.bioTooLong", { max: BIO_MAX }) : null
    const usernameEmpty = !!currentUsername && !cleanUsername

    const changes = {
        ...(name.trim() !== (user.name ?? "") && { name: name.trim() }),
        ...(cleanUsername && cleanUsername !== currentUsername && { username: cleanUsername }),
        ...(role.trim() !== (user.role ?? "") && { role: role.trim() || null }),
        ...(cleanBio(bio) !== (user.bio ?? "") && { bio: cleanBio(bio) || null }),
        ...(phone.trim() !== (user.phone ?? "") && { phone: phone.trim() || null }),
    }
    const dirty = Object.keys(changes).length > 0
    const canSave = dirty && !!name.trim() && !phoneError && !bioError && !usernameEmpty && usernameState.status !== "error" && usernameState.status !== "checking"

    // Photo is uploaded to Cloudinary (through the backend) as soon as it is picked.
    const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const picked = e.target.files?.[0]
        e.target.value = ""
        if (!picked) return
        if (!picked.type.startsWith("image/")) return void toast.error(t("common.chooseImage"))
        if (picked.size > MAX_IMAGE_BYTES) return void toast.error(t("common.imageTooLarge"))

        setPreview(URL.createObjectURL(picked))
        setUploading(true)
        try {
            const image = await uploadApi.image(picked)
            setUser(await usersApi.updateMe({ image }))
            toast.success(t("profile.photoUpdated"))
        } catch (error) {
            toast.error(getErrorMessage(error))
        } finally {
            setUploading(false)
            setPreview((url) => {
                if (url) URL.revokeObjectURL(url)
                return null
            })
        }
    }

    const handleSave = async () => {
        if (!canSave) return
        setSaving(true)
        try {
            const updated = await usersApi.updateMe(changes)
            setUser(updated)
            setName(updated.name ?? "")
            setUsername(updated.username ?? "")
            setRole(updated.role ?? "")
            setBio(updated.bio ?? "")
            setPhone(updated.phone ?? "")
            toast.success(t("profile.updated"))
        } catch (error) {
            toast.error(getErrorMessage(error))
        } finally {
            setSaving(false)
        }
    }

    const handleLogout = async () => {
        setConfirm(null)
        await logout()
    }

    const handleDelete = async () => {
        setDeleting(true)
        try {
            await usersApi.removeMe()
            setConfirm(null)
            toast.success(t("profile.deleted"))
            await logout() // clears the local session; the server session is already gone
        } catch (error) {
            toast.error(getErrorMessage(error))
            setDeleting(false)
        }
    }

    return (
        <div className="h-full overflow-y-auto bg-gray-50 pb-24 lg:pb-8">
            <div className="mx-auto max-w-2xl px-4 sm:px-6">
                <div id="profile-top" className="mt-6 scroll-mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                    <div className="h-28 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-600 sm:h-36" />

                    <div className="px-6 pb-6">
                        <div className="-mt-12 flex items-end justify-between sm:-mt-14">
                            <div className="relative">
                                <Avatar className="h-24 w-24 border-4 border-white bg-white shadow-md sm:h-28 sm:w-28">
                                    <AvatarImage src={preview ?? user.image ?? "/user.png"} className="object-cover" />
                                </Avatar>
                                {uploading && (
                                    <div className="absolute inset-0 flex items-center justify-center rounded-full bg-sky-900/50">
                                        <Loader2 className="h-6 w-6 animate-spin text-white" />
                                    </div>
                                )}
                            </div>

                            <input
                                ref={fileRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif"
                                className="hidden"
                                onChange={handleImageChange}
                            />
                            <button
                                id="profile-photo"
                                type="button"
                                disabled={uploading}
                                onClick={() => fileRef.current?.click()}
                                className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60"
                            >
                                <HiCamera className="h-4 w-4" />
                                {uploading ? t("profile.uploading") : t("profile.changePhoto")}
                            </button>
                        </div>

                        <h1 className="mt-4 text-2xl font-bold text-gray-900">{user.name || t("profile.yourProfile")}</h1>
                        <p className="text-sm text-gray-500">
                            {user.username ? `@${user.username}` : t("profile.noUsername")}
                            {user.role ? ` · ${user.role}` : ""}
                        </p>
                        {user.bio && <p className="mt-2 text-sm text-gray-700">{user.bio}</p>}
                    </div>
                </div>

                <section id="profile-details" className="mt-6 scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900">{t("profile.details")}</h2>
                    <p className="text-sm text-gray-500">{t("profile.detailsDesc")}</p>

                    <div className="mt-5 space-y-4">
                        <div className="space-y-1">
                            <Label htmlFor="name">{t("profile.name")}</Label>
                            <Input id="name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="username">{t("profile.username")}</Label>
                            <div className="relative" dir="ltr">
                                <span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">@</span>
                                <Input
                                    id="username"
                                    value={username}
                                    maxLength={30}
                                    autoComplete="off"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    placeholder="your.username"
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="ps-7 pe-9"
                                />
                                <span className="absolute end-3 top-1/2 -translate-y-1/2">
                                    {usernameState.status === "checking" && <Loader2 className="h-4 w-4 animate-spin text-gray-400" />}
                                    {usernameState.status === "ok" && <Check className="h-4 w-4 text-green-600" />}
                                    {usernameState.status === "error" && <X className="h-4 w-4 text-red-500" />}
                                </span>
                            </div>
                            <p
                                className={cn(
                                    "text-xs",
                                    usernameState.status === "error" || usernameEmpty ? "text-red-600" : usernameState.status === "ok" ? "text-green-600" : "text-gray-500",
                                )}
                            >
                                {usernameEmpty
                                    ? t("profile.usernameCantRemove")
                                    : usernameState.message ?? t("profile.usernameRules")}
                            </p>
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="role">{t("profile.role")}</Label>
                            <Input id="role" value={role} maxLength={50} placeholder={t("profile.rolePh")} onChange={(e) => setRole(e.target.value)} />
                            <p className="text-xs text-gray-500">{t("profile.visibleToContacts")}</p>
                        </div>

                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="bio">{t("profile.bio")}</Label>
                                <span className={cn("text-xs tabular-nums", bioError ? "font-medium text-red-600" : "text-gray-400")}>
                                    {bioLength}/{BIO_MAX}
                                </span>
                            </div>
                            <textarea
                                id="bio"
                                rows={2}
                                value={bio}
                                placeholder={t("profile.bioPh")}
                                aria-invalid={!!bioError}
                                onChange={(e) => setBio(e.target.value)}
                                // A bio is a single line: Enter never inserts a line break.
                                onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                                className={cn(
                                    "flex w-full resize-none rounded-md border bg-background px-3 py-2 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 md:text-sm",
                                    bioError ? "border-red-500 focus-visible:ring-red-500" : "border-input focus-visible:ring-ring",
                                )}
                            />
                            <p className={cn("text-xs", bioError ? "text-red-600" : "text-gray-500")}>
                                {bioError ?? t("profile.bioHint")}
                            </p>
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="phone">{t("profile.phone")}</Label>
                            <Input
                                id="phone"
                                type="tel"
                                inputMode="tel"
                                value={phone}
                                maxLength={20}
                                placeholder="+92 300 1234567"
                                onChange={(e) => setPhone(e.target.value)}
                            />
                            <p className={cn("text-xs", phoneError ? "text-red-600" : "text-gray-500")}>
                                {phoneError ?? t("profile.phoneHint")}
                            </p>
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="email">{t("profile.email")}</Label>
                            <Input id="email" type="email" value={user.email ?? ""} disabled readOnly />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="since">{t("profile.since")}</Label>
                            <Input id="since" value={formatDate(user.createdAt, "d MMMM yyyy")} disabled readOnly />
                        </div>
                    </div>

                    <div className="mt-6 flex justify-end">
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={!canSave || saving}
                            className="inline-flex min-w-32 items-center justify-center rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : t("profile.save")}
                        </button>
                    </div>
                </section>

                <section id="profile-account" className="mt-6 scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900">{t("profile.account")}</h2>

                    <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-900">{t("profile.logout")}</p>
                            <p className="text-sm text-gray-500">{t("profile.logoutDesc")}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setConfirm("logout")}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
                        >
                            <HiArrowLeftOnRectangle className="rtl-flip h-5 w-5" />
                            {t("profile.logout")}
                        </button>
                    </div>

                    <div className="mt-5 flex flex-col gap-4 border-t border-red-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-sm font-medium text-red-600">{t("profile.delete")}</p>
                            <p className="text-sm text-gray-500">{t("profile.deleteDesc")}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setConfirm("delete")}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                        >
                            <HiTrash className="h-5 w-5" />
                            {t("profile.delete")}
                        </button>
                    </div>
                </section>
            </div>

            <AlertDialog open={confirm === "logout"} onOpenChange={(open) => !open && setConfirm(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t("profile.logoutTitle")}</AlertDialogTitle>
                        <AlertDialogDescription>{t("profile.logoutConfirmDesc")}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                        <button type="button" onClick={handleLogout} className={buttonVariants()}>
                            {t("profile.logout")}
                        </button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={confirm === "delete"} onOpenChange={(open) => !open && !deleting && setConfirm(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t("profile.deleteTitle")}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t("profile.deleteConfirmDesc")}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>{t("common.cancel")}</AlertDialogCancel>
                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={deleting}
                            className={cn(buttonVariants({ variant: "destructive" }), "min-w-36")}
                        >
                            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : t("profile.delete")}
                        </button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

export default ProfilePage
