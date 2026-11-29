"use client"
import { useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { formatDate } from "@/lib/dates";
import { urlKind } from "@/lib/media";
import useT from "@/hooks/useT";
import { FullConversationType } from "@/types/index";
import useOtherUser from "@/hooks/useOtherUser";
import clsx from "clsx";
import Avataar from "@/components/ui/Avataar";
import AvatarGroup from "./AvatarGroup";

interface Props {
    data: FullConversationType
    selected?: boolean;

}

const ConversationBox = ({ data, selected }: Props) => {
    const router = useRouter()
    const t = useT()
    const otherUser = useOtherUser(data)
    const { user: me } = useAuth();


    const handleClick = useCallback(() => {
        router.push(`${data.isGroup ? "/groups" : "/conversations"}/${data.id}`)
    }, [data.id, data.isGroup, router])

    const lastMessage = useMemo(() => {
        const message = data.messages || [];
        return message[message.length - 1];
    }, [data.messages])


    const hasSeen = useMemo(() => {
        if (!lastMessage) {
            return false
        }
        const seenArray = lastMessage.seen || [];
        if (!me?.id) {
            return false
        }
        return seenArray.some((user) => user.id === me.id)
    }, [me?.id, lastMessage])

    const lastMessageText = useMemo(() => {
        if (lastMessage?.deletedAt) {
            return t('chat.deletedShort')
        }
        if (lastMessage?.image) {
            return urlKind(lastMessage.image) === 'video' ? t('conv.sentVideo') : t('conv.sentImage')
        }
        if (lastMessage?.body) {
            return lastMessage.body;
        }
        return t('conv.started')
    }, [lastMessage, t])
    return (
        <div className={clsx("w-full relative flex items-center gap-3 hover:bg-neutral-100 rounded-lg transition cursor-pointer p-3", selected ? "bg-neutral-100" : "bg-white")} onClick={handleClick}>
            {data.isGroup ? (<AvatarGroup users={data.users} />) : (<Avataar user={otherUser} />)}

            <div className="min-w-0 flex-1">
                <div className="focus:outline-none">
                    <div className="flex justify-between items-center mb-1">
                        <p className="text-sm font-medium text-gray-900">
                            {data.name || otherUser.name}
                        </p>
                        {lastMessage?.createdAt && (
                            <p className="text-xs text-gray-400 font-light">
                                {formatDate(lastMessage.createdAt, 'p')}
                            </p>
                        )}
                    </div>
                    <p className={clsx("truncate text-sm", hasSeen ? 'text-gray-500' : "text-black font-medium")}>
                        {lastMessageText}
                    </p>
                </div>
            </div>
        </div>
    )
}

export default ConversationBox