"use client"
import Avataar from "@/components/ui/Avataar";
import useOtherUser from "@/hooks/useOtherUser";
import { Conversation, User } from "@/types/index"
import Link from "next/link";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { HiChevronLeft } from "react-icons/hi";
import { HiEllipsisHorizontal } from "react-icons/hi2";
import ProfilePopup from "./ProfilePopup";
import AvatarGroup from "../../component/AvatarGroup";
import useActiveList from "@/hooks/useActiveList";
import useT from "@/hooks/useT";

const ProfileDrawer = dynamic(() => import("./ProfileDwawer"), { ssr: false });

interface HeaderProps {
    conversation: Conversation & {
        users: User[];
    }
    user: User
}
const Header = ({ conversation, user: CurrentUser }: HeaderProps) => {
    const t = useT()
    const [openDrower, setopenDrower] = useState(false)
    const [drawerMounted, setDrawerMounted] = useState(false) // the drawer code is only downloaded once it is first opened
    const [openPopup, setOpenPopup] = useState(false)
    const otherUser = useOtherUser(conversation)
    const { members } = useActiveList()
    const isActive = !!otherUser?.id && members.includes(otherUser.id);
    const statusText = useMemo(() => {
        if (conversation.isGroup) {
            return t('chat.members', { n: conversation.users.length });
        }
        return isActive ? t('chat.active') : t('chat.offline');
    }, [isActive, conversation, t])

    const preloadDrawer = () => {
        void import("./ProfileDwawer")
        if (conversation.isGroup) void import("./GroupInfo")
    }


    return (
        <>
            {drawerMounted && (
                <ProfileDrawer
                    data={conversation}
                    isOpen={openDrower}
                    isClose={() => setopenDrower(false)}
                />
            )}
            <ProfilePopup
                data={conversation}
                otherUser={otherUser}
                isOpen={openPopup}
                onClose={() => setOpenPopup(false)}
            />
            <div className="bg-white w-full flex border-b-[1px] sm:pz-4 py-3 px-4 lg:px-6 justify-between items-center shadow-sm">
                <div className="flex gap-3 items-center">
                    <Link href={conversation.isGroup ? "/groups" : "/conversations"} className="lg:hidden block text-sky-600 hover:text-sky-700 transition cursor-pointer">
                        <HiChevronLeft size={32} className="rtl-flip" />
                    </Link>
                    {/* Picture + name open the profile popup. */}
                    <button
                        type="button"
                        onClick={() => setOpenPopup(true)}
                        aria-label={t('chat.openProfile')}
                        title={t('chat.openProfile')}
                        className="flex min-w-0 items-center gap-3 rounded-lg text-start transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                    >
                        {conversation.isGroup ? (<AvatarGroup image={conversation.image} />) : (<Avataar user={otherUser} />)}

                        <div className="flex min-w-0 flex-col">
                            <div className="truncate">
                                {conversation.name || otherUser.name}
                            </div>
                            <div className="text-xs font-light text-neutral-500">
                                {statusText}
                            </div>
                        </div>
                    </button>
                </div>
                <button type="button" onClick={() => { setDrawerMounted(true); setopenDrower(true) }} onPointerEnter={preloadDrawer} onPointerDown={preloadDrawer} aria-label={t('chat.viewDetails')} title={t('chat.viewDetails')} className="rounded-full text-sky-600 transition hover:text-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600">
                    <HiEllipsisHorizontal size={32} />
                </button>
            </div>
            {conversation.isGroup && (
                <>
                    <div className="text-xs font-light my-2  text-neutral-500 flex justify-center items-center ">
                        <p className="bg-gray-100 rounded-md py-2 px-2">{t('chat.createdGroup', { name: conversation.Creater === CurrentUser.name ? t('chat.youSubject') : (conversation.Creater ?? '') })}</p>
                    </div>
                    <div >
                        {conversation.users.map((user) => (
                            conversation.Creater !== user.name && (
                                <div key={user.id} className="text-xs font-light my-2  text-neutral-500 flex justify-center items-center ">
                                    <p className="bg-gray-100 rounded-md py-2 px-2">
                                        {t('chat.addedMember', { creator: conversation.Creater ?? '', name: user.name == CurrentUser.name ? t('chat.youObject') : (user.name ?? '') })}
                                    </p>
                                </div>
                            )
                        ))}
                    </div>
                </>
            )}
        </>
    )
}

export default Header 