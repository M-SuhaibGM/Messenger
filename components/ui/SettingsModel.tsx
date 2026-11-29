import { User } from "@/types/index"
import {
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useState } from "react"
import toast from "react-hot-toast"
import Avataar from "./Avataar"
import { useAuth } from "@/context/AuthContext"
import { getErrorMessage, uploadApi, usersApi } from "@/lib/api"

interface Props {
    currentUser: User
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

const SettingsModal = ({ currentUser }: Props) => {
    const { setUser } = useAuth()
    const [name, setName] = useState(currentUser.name || "")
    const [preview, setPreview] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [file, setFile] = useState<File | null>(null)

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const picked = e.target.files?.[0]
        if (!picked) return
        if (!picked.type.startsWith("image/")) return void toast.error("Please choose an image file")
        if (picked.size > MAX_IMAGE_BYTES) return void toast.error("Image is too large (max 5 MB)")
        setFile(picked)
        const reader = new FileReader()
        reader.onload = (event) => setPreview((event.target?.result as string) ?? null)
        reader.readAsDataURL(picked)
    }

    const handleSubmit = async () => {
        if (!name.trim()) return void toast.error("Name is required")
        setIsLoading(true)
        try {
            const image = file ? await uploadApi.image(file) : undefined
            const updated = await usersApi.updateMe({ name: name.trim(), ...(image && { image }) })
            setUser(updated)
            setFile(null)
            setPreview(null)
            toast.success("Profile updated successfully!")
        } catch (error) {
            toast.error(getErrorMessage(error))
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Profile Settings</AlertDialogTitle>
                <AlertDialogDescription>
                    Update your profile information
                </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="space-y-4">
                {/* Profile Picture */}
                <div className="flex flex-col items-center space-y-2">
                    <label htmlFor="profile-picture" className="cursor-pointer">
                        <Avataar user={preview ? { ...currentUser, image: preview } : currentUser} />
                    </label>
                    <input
                        id="profile-picture"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="hidden"
                        onChange={handleImageChange}
                    />
                    <p className="text-sm text-muted-foreground">
                        Click to change profile picture
                    </p>
                </div>
                <div className="space-y-1">
                    <Label htmlFor="name">Name</Label>
                    <Input
                        id="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />
                </div>

                <div className="space-y-1">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={currentUser.email ?? ""} disabled readOnly />
                </div>
            </div>

            <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleSubmit} disabled={isLoading}>
                    {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        "Save Changes"
                    )}
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    )
}

export default SettingsModal
