"use client"
import { useRef, useState } from "react"
import toast from "react-hot-toast"
import { format } from "date-fns"
import { HiArrowLeftOnRectangle, HiCamera } from "react-icons/hi2"
import { Loader2 } from "lucide-react"
import ProfileSkeleton from "@/components/skeletons/ProfileSkeleton"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/context/AuthContext"
import { getErrorMessage, uploadApi, usersApi } from "@/lib/api"

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

const ProfilePage = () => {
    const { user, setUser, logout } = useAuth()
    const fileRef = useRef<HTMLInputElement>(null)
    const [name, setName] = useState(user?.name ?? "")
    const [preview, setPreview] = useState<string | null>(null)
    const [uploading, setUploading] = useState(false)
    const [saving, setSaving] = useState(false)

    if (!user) return <ProfileSkeleton />

    const dirty = name.trim() !== (user.name ?? "")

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
        if (!name.trim()) return void toast.error("Name is required")
        setSaving(true)
        try {
            setUser(await usersApi.updateMe({ name: name.trim() }))
            toast.success("Profile updated")
        } catch (error) {
            toast.error(getErrorMessage(error))
        } finally {
            setSaving(false)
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
                        <p className="text-sm text-gray-500">{user.email}</p>
                    </div>
                </div>

                <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900">Details</h2>
                    <p className="text-sm text-gray-500">Your account information.</p>

                    <div className="mt-5 space-y-4">
                        <div className="space-y-1">
                            <Label htmlFor="name">Name</Label>
                            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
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
                            disabled={!dirty || saving}
                            className="inline-flex min-w-32 items-center justify-center rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save changes"}
                        </button>
                    </div>
                </section>

                <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900">Account</h2>
                    <p className="text-sm text-gray-500">Sign out of Messenger on this device.</p>
                    <button
                        type="button"
                        onClick={() => logout()}
                        className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                    >
                        <HiArrowLeftOnRectangle className="h-5 w-5" />
                        Log out
                    </button>
                </section>
            </div>
        </div>
    )
}

export default ProfilePage
