"use client"
import Link from "next/link"
import { ExternalLink } from "lucide-react"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import useActiveList from "@/hooks/useActiveList"
import useT from "@/hooks/useT"
import { Conversation, User } from "@/types/index"
import { cn } from "@/lib/utils"

interface Props {
    data: Conversation & { users: User[] }
    /** The other person of a one-to-one chat. */
    otherUser?: User
    isOpen: boolean
    onClose: () => void
}

const Photo = ({ user, className }: { user: User; className?: string }) => (
    <Avatar className={cn("h-full w-full rounded-none", className)}>
        <AvatarImage src={user.image ?? "/user.png"} alt={user.name ?? ""} className="object-cover" />
    </Avatar>
)

/** Popup opened from the chat navbar: a big picture and the person's (or group's) details. */
const ProfilePopup = ({ data, otherUser, isOpen, onClose }: Props) => {
    const t = useT()
    const { members } = useActiveList()
    const isActive = !!otherUser?.id && members.includes(otherUser.id)

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent closeLabel={t("drawer.close")}>
                {data.isGroup || !otherUser ? (
                    <>
                        <div className="bg-gray-100 px-6 pb-4 pt-10 text-center">
                            <DialogTitle className="text-xl">{data.name}</DialogTitle>
                            <DialogDescription className="mt-1">{t("chat.members", { n: data.users.length })}</DialogDescription>
                        </div>
                        <ul className="max-h-72 space-y-1 overflow-y-auto px-3 pb-4">
                            {data.users.map((user) => (
                                <li key={user.id} className="flex items-center gap-3 rounded-lg p-2">
                                    <Avatar className="h-10 w-10">
                                        <AvatarImage src={user.image ?? "/user.png"} alt="" />
                                    </Avatar>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-gray-900">{user.name}</p>
                                        <p className="truncate text-xs text-gray-500">{user.role || user.email}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </>
                ) : (
                    <>
                        <div className="aspect-square w-full bg-gray-100">
                            <Photo user={otherUser} />
                        </div>
                        <div className="space-y-4 px-6 pb-6">
                            <div>
                                <DialogTitle className="text-xl">{otherUser.name}</DialogTitle>
                                <DialogDescription className="mt-1 flex items-center gap-2">
                                    <span className={cn("h-2 w-2 rounded-full", isActive ? "bg-green-500" : "bg-gray-400")} aria-hidden />
                                    {isActive ? t("chat.active") : t("chat.offline")}
                                    {otherUser.username && <span className="text-gray-500">· @{otherUser.username}</span>}
                                </DialogDescription>
                            </div>
                            <dl className="space-y-3 text-sm">
                                {otherUser.role && (
                                    <div>
                                        <dt className="text-xs font-medium text-gray-500">{t("drawer.role")}</dt>
                                        <dd className="text-gray-900">{otherUser.role}</dd>
                                    </div>
                                )}
                                {otherUser.bio && (
                                    <div>
                                        <dt className="text-xs font-medium text-gray-500">{t("drawer.about")}</dt>
                                        <dd className="break-words text-gray-900">{otherUser.bio}</dd>
                                    </div>
                                )}
                                {otherUser.email && (
                                    <div>
                                        <dt className="text-xs font-medium text-gray-500">{t("drawer.email")}</dt>
                                        <dd className="break-all text-gray-900">{otherUser.email}</dd>
                                    </div>
                                )}
                            </dl>
                            <Link
                                href={`/users/${otherUser.id}`}
                                onClick={onClose}
                                className="inline-flex items-center gap-2 text-sm font-semibold text-sky-600 transition hover:text-sky-700"
                            >
                                {t("drawer.viewProfile")}
                                <ExternalLink className="h-4 w-4" aria-hidden />
                            </Link>
                        </div>
                    </>
                )}
            </DialogContent>
        </Dialog>
    )
}

export default ProfilePopup
