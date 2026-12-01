"use client"
import { useMemo, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { formatDate } from "@/lib/dates";
import { urlKind } from "@/lib/media";
import { isUnread, snippet, visibleReaction } from "@/lib/chat";
import useT from "@/hooks/useT";
import { FullConversationType } from "@/types/index";
import useOtherUser from "@/hooks/useOtherUser";
import clsx from "clsx";
import Avataar from "@/components/ui/Avataar";
import AvatarGroup from "./AvatarGroup";
import ProfilePopup from "../[conversationId]/components/ProfilePopup";

interface Props {
    data: FullConversationType
    selected?: boolean;

}

const ConversationBox = ({ data, selected }: Props) => {
    const router = useRouter()
    const t = useT()
    const otherUser = useOtherUser(data)
    const { user: me } = useAuth();
    const [openPopup, setOpenPopup] = useState(false)


    const handleClick = useCallback(() => {
        router.push(`${data.isGroup ? "/groups" : "/conversations"}/${data.id}`)
    }, [data.id, data.isGroup, router])

    const lastMessage = useMemo(() => {
        const message = data.messages || [];
        return message[message.length - 1];
    }, [data.messages])


    // A reaction newer than the last message is shown instead of it ("Ali reacted ❤️ to “hello”").
    const reaction = visibleReaction(data)
    const unread = isUnread(data, me?.id)

    const lastMessageText = useMemo(() => {
        if (reaction) {
            const text = snippet({ body: reaction.body, image: reaction.image, deletedAt: null }, t)
            const mine = reaction.userId === me?.id
            const name = data.users.find((u) => u.id === reaction.userId)?.name?.split(" ")[0] || ""
            const vars = { emoji: reaction.emoji, text, name }
            if (!text) return t(mine ? 'conv.reactedYouNoText' : 'conv.reactedNoText', vars)
            return t(mine ? 'conv.reactedYou' : 'conv.reacted', vars)
        }
        if (lastMessage?.deletedAt) {
            return t('chat.deletedShort')
        }
        if (lastMessage?.image) {
            const kind = urlKind(lastMessage.image)
            return kind === 'video' ? t('conv.sentVideo') : kind === 'file' ? t('conv.sentFile') : kind === 'audio' ? t('conv.sentVoice') : t('conv.sentImage')
        }
        if (lastMessage?.body) {
            // In a group, say who wrote it; in a 1:1 chat prefix only my own messages.
            const mine = lastMessage.senderId === me?.id
            return data.isGroup && !mine ? `${lastMessage.sender?.name?.split(" ")[0] ?? ""}: ${lastMessage.body}` : lastMessage.body
        }
        return t('conv.started')
    }, [reaction, lastMessage, data.users, data.isGroup, me?.id, t])

    const time = reaction?.at ?? lastMessage?.createdAt
    return (
        <>
        {openPopup && <ProfilePopup data={data} otherUser={otherUser} isOpen onClose={() => setOpenPopup(false)} />}
        <div className={clsx("w-full relative flex items-center gap-3 hover:bg-neutral-100 rounded-lg transition cursor-pointer p-3", selected ? "bg-neutral-100" : "bg-white")} onClick={handleClick}>
            {/* The picture opens the profile popup; the rest of the row opens the chat. */}
            <div role="button" tabIndex={0} aria-label={t('chat.openProfile')} className="shrink-0" onClick={(e) => { e.stopPropagation(); setOpenPopup(true) }} onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); setOpenPopup(true) } }}>
                {data.isGroup ? (<AvatarGroup users={data.users} image={data.image} />) : (<Avataar user={otherUser} />)}
            </div>

            <div className="min-w-0 flex-1">
                <div className="focus:outline-none">
                    <div className="flex justify-between items-center mb-1">
                        <p className="text-sm font-medium text-gray-900">
                            {data.name || otherUser.name}
                        </p>
                        {time && (
                            <p className={clsx("text-xs font-light", unread ? "text-sky-600" : "text-gray-400")}>
                                {formatDate(time, 'p')}
                            </p>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <p className={clsx("min-w-0 flex-1 truncate text-sm", unread ? "text-black font-medium" : "text-gray-500")}>
                            {lastMessageText}
                        </p>
                        {unread && <span aria-label={t('conv.unread')} className="h-2.5 w-2.5 shrink-0 rounded-full bg-sky-500" />}
                    </div>
                </div>
            </div>
        </div>
        </>
    )
}

export default ConversationBox