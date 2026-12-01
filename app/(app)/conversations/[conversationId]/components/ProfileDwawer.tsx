import useOtherUser from "@/hooks/useOtherUser"
import { Conversation, User } from "@/types/index"
import { formatDate } from "@/lib/dates"
import useT from "@/hooks/useT"
import { Fragment, useMemo } from "react"
import { Dialog, Transition } from "@headlessui/react"
import { IoClose } from 'react-icons/io5'
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { conversationsApi, getErrorMessage } from "@/lib/api"
import useConversation from "@/hooks/useConversation"
import toast from "react-hot-toast"
import { Eraser, Loader2, User as UserIcon } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import GroupInfo from "./GroupInfo"
import useActiveList from "@/hooks/useActiveList"


interface Props {
    data: Conversation & {
        users: User[]
    }
    isClose: () => void
    isOpen: boolean
}

const ProfileDrawer = ({ data, isClose, isOpen }: Props) => {
    const t = useT()
    const [loading, setloading] = useState(false)
    const [confirm, setConfirm] = useState(false)
    const otherUser = useOtherUser(data)
    const { conversationId } = useConversation()
    const { members } = useActiveList()
    const isActive = !!otherUser?.id && members.includes(otherUser.id);

    const joinedData = useMemo(() => {
        return formatDate(otherUser.createdAt, 'PP')
    }, [otherUser.createdAt])

    const title = useMemo(() => {
        return data.name || otherUser.name
    }, [data.name, otherUser.name])

    const statusText = useMemo(() => {
        return isActive ? t('chat.active') : t('chat.offline');
    }, [isActive, t])

    const onClear = () => {
        setloading(true)
        conversationsApi.clear(conversationId)
            .then(() => {
                setConfirm(false)
                isClose()
                toast.success(t("drawer.cleared"))
            })
            .catch((error: unknown) => {
                toast.error(getErrorMessage(error, t('drawer.clearFailed')))
            })
            .finally(() => setloading(false));
    }

    return (
        <Transition.Root show={isOpen} as={Fragment}>

            <Dialog as='div' className="relative z-50" onClose={isClose}>
                <AlertDialog open={confirm} onOpenChange={setConfirm}>
                    <Transition.Child
                        as={Fragment}
                        enter="ease-out duration-500"
                        enterFrom="opacity-0"
                        enterTo="opacity-100"
                        leave="ease-in duration-500"
                        leaveFrom="opacity-100"
                        leaveTo="opacity-0"
                    >
                        <div className="fixed inset-0 bg-black bg-opacity-40" />
                    </Transition.Child>

                    <div className="fixed inset-0 overflow-hidden">
                        <div className="absolute inset-0 overflow-hidden">
                            <div className="fixed inset-y-0 end-0 flex max-w-full ps-10">
                                <Transition.Child
                                    as={Fragment}
                                    enter="transform transition ease-in-out duration-500"
                                    enterFrom="translate-x-full rtl:-translate-x-full"
                                    enterTo="translate-x-0"
                                    leave="transform transition ease-in-out duration-500"
                                    leaveFrom="translate-x-0"
                                    leaveTo="translate-x-full rtl:-translate-x-full"
                                >
                                  // Panel background + text
                                    <Dialog.Panel className="pointer-events-auto w-screen max-w-md">
                                        {data.isGroup ? (
                                            <GroupInfo data={data} isClose={isClose} onClear={() => setConfirm(true)} />
                                        ) : (
                                            <div className="flex h-full flex-col overflow-y-scroll bg-background text-foreground py-6 shadow-xl">
                                                <div className="px-4 sm:px-6">
                                                    <div className="flex items-start justify-end">
                                                        <div className="ms-3 flex h-7 items-center">
                                                            <button
                                                                type="button"
                                                                onClick={isClose}
                                                                className="rounded-md bg-background text-muted-foreground hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                                            >
                                                                <span className="sr-only">{t("drawer.close")}</span>
                                                                <IoClose className="h-6 w-6" aria-hidden="true" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="relative mt-6 flex-1 px-4 sm:px-6">
                                                    <div className="flex flex-col items-center">
                                                        <div className="mb-2">
                                                            <Avatar className="h-28 w-28">
                                                                <AvatarImage
                                                                    src={otherUser.image ?? "/user.png"}
                                                                    alt={t("drawer.photo")}
                                                                    className="object-cover"
                                                                />
                                                            </Avatar>
                                                        </div>
                                                        <div className="text-foreground">{title}</div>
                                                        <div className="text-sm text-muted-foreground">{statusText}</div>
                                                    </div>

                                                    <div className="flex gap-10 my-8 justify-center">
                                                        {!data.isGroup && (
                                                            <Link
                                                                href={`/users/${otherUser.id}`}
                                                                className="flex flex-col gap-3 items-center hover:opacity-75"
                                                            >
                                                                <div className="w-10 h-10 bg-muted text-foreground rounded-full flex items-center justify-center">
                                                                    <UserIcon size={20} />
                                                                </div>
                                                                <div className="text-sm font-light text-muted-foreground">
                                                                    {t("drawer.profile")}
                                                                </div>
                                                            </Link>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => setConfirm(true)}
                                                            className="flex flex-col gap-3 items-center hover:opacity-75"
                                                        >
                                                            <div className="w-10 h-10 bg-muted text-foreground rounded-full flex items-center justify-center">
                                                                <Eraser size={20} />
                                                            </div>
                                                            <div className="text-sm font-light text-muted-foreground">
                                                                {t("drawer.clear")}
                                                            </div>
                                                        </button>
                                                    </div>

                                                    <div className="w-full pt-5">
                                                        <dl className="space-y-8 px-4 sm:space-y-6 sm:px-6">
                                                            {!data.isGroup && (
                                                                <>
                                                                    <div className="sm:grid sm:grid-cols-3 sm:gap-4">
                                                                        <dt className="text-sm font-medium text-muted-foreground">
                                                                            {t("drawer.status")}
                                                                        </dt>
                                                                        <dd className="mt-1 flex items-center gap-2 text-sm text-foreground sm:col-span-2">
                                                                            <span
                                                                                className={
                                                                                    isActive
                                                                                        ? "h-2 w-2 rounded-full bg-green-500"
                                                                                        : "h-2 w-2 rounded-full bg-muted-foreground"
                                                                                }
                                                                                aria-hidden
                                                                            />
                                                                            {statusText}
                                                                        </dd>
                                                                    </div>

                                                                    {otherUser.username && (
                                                                        <div className="sm:grid sm:grid-cols-3 sm:gap-4">
                                                                            <dt className="text-sm font-medium text-muted-foreground">
                                                                                {t("drawer.username")}
                                                                            </dt>
                                                                            <dd className="mt-1 text-sm text-foreground sm:col-span-2">
                                                                                @{otherUser.username}
                                                                            </dd>
                                                                        </div>
                                                                    )}

                                                                    {otherUser.role && (
                                                                        <div className="sm:grid sm:grid-cols-3 sm:gap-4">
                                                                            <dt className="text-sm font-medium text-muted-foreground">
                                                                                {t("drawer.role")}
                                                                            </dt>
                                                                            <dd className="mt-1 text-sm text-foreground sm:col-span-2">
                                                                                {otherUser.role}
                                                                            </dd>
                                                                        </div>
                                                                    )}

                                                                    {otherUser.bio && (
                                                                        <div className="sm:grid sm:grid-cols-3 sm:gap-4">
                                                                            <dt className="text-sm font-medium text-muted-foreground">
                                                                                {t("drawer.about")}
                                                                            </dt>
                                                                            <dd className="mt-1 break-words text-sm text-foreground sm:col-span-2">
                                                                                {otherUser.bio}
                                                                            </dd>
                                                                        </div>
                                                                    )}

                                                                    <div className="sm:grid sm:grid-cols-3 sm:gap-4">
                                                                        <dt className="text-sm font-medium text-muted-foreground">
                                                                            {t("drawer.email")}
                                                                        </dt>
                                                                        <dd className="mt-1 break-all text-sm text-foreground sm:col-span-2">
                                                                            {otherUser.email}
                                                                        </dd>
                                                                    </div>

                                                                    <div className="sm:grid sm:grid-cols-3 sm:gap-4">
                                                                        <dt className="text-sm font-medium text-muted-foreground">
                                                                            {t("drawer.joined")}
                                                                        </dt>
                                                                        <dd className="mt-1 text-sm text-foreground sm:col-span-2">
                                                                            <time dateTime={joinedData}>{joinedData}</time>
                                                                        </dd>
                                                                    </div>
                                                                </>
                                                            )}
                                                        </dl>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </Dialog.Panel>
                                </Transition.Child>
                            </div>
                        </div>
                    </div>

                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>{t("drawer.sure")}</AlertDialogTitle>
                            <AlertDialogDescription>
                                {t("drawer.clearDesc")}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                            <Button disabled={loading} onClick={onClear} variant='outline' className="bg-red-500 text-white hover:bg-red-600">{t("drawer.clear")} {loading && <Loader2 className="animate-spin h-3 w-3" />}</Button>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </Dialog>
        </Transition.Root>
    )
}

export default ProfileDrawer