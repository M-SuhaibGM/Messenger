"use client"
import { useEffect, useRef, useState } from "react"
import toast from "react-hot-toast"
import { format } from "date-fns"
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
import { getErrorMessage, uploadApi, usersApi } from "@/lib/api"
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
            return setUsernameState({ status: "error", message: "3-30 characters: letters, numbers, \"_\" or \".\"" })
        }
        setUsernameState({ status: "checking" })
        let cancelled = false
        const timer = setTimeout(() => {
            usersApi.usernameAvailable(cleanUsername)
                .then((res) => {
                    if (!cancelled) setUsernameState(res.available ? { status: "ok", message: "Username is available" } : { status: "error", message: res.reason })
                })
                .catch(() => { if (!cancelled) setUsernameState({ status: "idle" }) })
        }, 400)
        return () => {
            cancelled = true
            clearTimeout(timer)
        }
    }, [cleanUsername, currentUsername])

    if (!user) return <ProfileSkeleton />

    const phoneError = phone.trim() && !PHONE_RE.test(phone.trim()) ? "Enter a valid phone number, e.g. +92 300 1234567" : null
    const bioLength = countChars(cleanBio(bio))
    const bioError = bioLength > BIO_MAX ? `Bio can be at most ${BIO_MAX} characters` : null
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
        if (!picked.type.startsWith("image/")) return void toast.error("Please choose an image file")
        if (picked.size > MAX_IMAGE_BYTES) return void toast.error("Image is too large (max 5 MB)")

        setPreview(URL.createObjectURL(picked))
        setUploading(true)
        try {
            const image = await uploadApi.image(picked)
            setUser(await usersApi.updateMe({ image }))
            toast.success("Profile photo updated")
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
            toast.success("Profile updated")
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
            toast.success("Your account was deleted")
            await logout() // clears the local session; the server session is already gone
        } catch (error) {
            toast.error(getErrorMessage(error))
            setDeleting(false)
        }
    }

    return (
        <div className="h-full overflow-y-auto bg-gray-50 pb-24 lg:pb-8">
            <div className="mx-auto max-w-2xl px-4 sm:px-6">
                <div className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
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
                                type="button"
                                disabled={uploading}
                                onClick={() => fileRef.current?.click()}
                                className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60"
                            >
                                <HiCamera className="h-4 w-4" />
                                {uploading ? "Uploading…" : "Change photo"}
                            </button>
                        </div>

                        <h1 className="mt-4 text-2xl font-bold text-gray-900">{user.name || "Your profile"}</h1>
                        <p className="text-sm text-gray-500">
                            {user.username ? `@${user.username}` : "No username yet"}
                            {user.role ? ` · ${user.role}` : ""}
                        </p>
                        {user.bio && <p className="mt-2 text-sm text-gray-700">{user.bio}</p>}
                    </div>
                </div>

                <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900">Details</h2>
                    <p className="text-sm text-gray-500">Your account information.</p>

                    <div className="mt-5 space-y-4">
                        <div className="space-y-1">
                            <Label htmlFor="name">Name</Label>
                            <Input id="name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="username">Username</Label>
                            <div className="relative">
                                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">@</span>
                                <Input
                                    id="username"
                                    value={username}
                                    maxLength={30}
                                    autoComplete="off"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    placeholder="your.username"
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="pl-7 pr-9"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2">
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
                                    ? "A username can't be removed once set."
                                    : usernameState.message ?? "Unique. Letters, numbers, \"_\" and \".\" only."}
                            </p>
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="role">Role</Label>
                            <Input id="role" value={role} maxLength={50} placeholder="e.g. Product Designer" onChange={(e) => setRole(e.target.value)} />
                            <p className="text-xs text-gray-500">People in your invite list can see this.</p>
                        </div>

                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="bio">Bio</Label>
                                <span className={cn("text-xs tabular-nums", bioError ? "font-medium text-red-600" : "text-gray-400")}>
                                    {bioLength}/{BIO_MAX}
                                </span>
                            </div>
                            <textarea
                                id="bio"
                                rows={2}
                                value={bio}
                                placeholder="Hey there! I am using Messenger."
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
                                {bioError ?? "A short line about you. People in your invite list can see it."}
                            </p>
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="phone">Phone number</Label>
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
                                {phoneError ?? "Private: only you can see your phone number."}
                            </p>
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="email">Email</Label>
                            <Input id="email" type="email" value={user.email ?? ""} disabled readOnly />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="since">Member since</Label>
                            <Input id="since" value={format(new Date(user.createdAt), "d MMMM yyyy")} disabled readOnly />
                        </div>
                    </div>

                    <div className="mt-6 flex justify-end">
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={!canSave || saving}
                            className="inline-flex min-w-32 items-center justify-center rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save changes"}
                        </button>
                    </div>
                </section>

                <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900">Account</h2>

                    <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-900">Log out</p>
                            <p className="text-sm text-gray-500">Sign out of Messenger on this device.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setConfirm("logout")}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
                        >
                            <HiArrowLeftOnRectangle className="h-5 w-5" />
                            Log out
                        </button>
                    </div>

                    <div className="mt-5 flex flex-col gap-4 border-t border-red-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-sm font-medium text-red-600">Delete account</p>
                            <p className="text-sm text-gray-500">Permanently delete your account, chats and invites. This can&apos;t be undone.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setConfirm("delete")}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                        >
                            <HiTrash className="h-5 w-5" />
                            Delete account
                        </button>
                    </div>
                </section>
            </div>

            <AlertDialog open={confirm === "logout"} onOpenChange={(open) => !open && setConfirm(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Log out of Messenger?</AlertDialogTitle>
                        <AlertDialogDescription>You&apos;ll need to sign in again to see your chats.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <button type="button" onClick={handleLogout} className={buttonVariants()}>
                            Log out
                        </button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={confirm === "delete"} onOpenChange={(open) => !open && !deleting && setConfirm(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This permanently deletes your profile, your messages, your one-to-one chats and your invites. Other people will no
                            longer see you. This can&apos;t be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={deleting}
                            className={cn(buttonVariants({ variant: "destructive" }), "min-w-36")}
                        >
                            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete account"}
                        </button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

export default ProfilePage
