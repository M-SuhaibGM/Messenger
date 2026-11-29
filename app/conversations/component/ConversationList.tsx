"use client"
import useConversation from "@/hooks/useConversation";
import { FullConversationType, FullMessageType, User } from "@/types/index";
import clsx from "clsx";
import { MdOutlineGroupAdd } from "react-icons/md"
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ConversationBox from "./ConversationBox";
import {
    AlertDialog,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog"
import GroupModel from "./GroupModel";
import { getSocket } from "@/lib/socket";

interface Props {
    initialItems: FullConversationType[];
    user: User[];
}

const ConversationList = ({ initialItems, user }: Props) => {
    const [items, setitems] = useState(initialItems);
    const [open, setopen] = useState(false)
    const router = useRouter();

    const { conversationId, isOpen } = useConversation()

    useEffect(() => {
        const socket = getSocket();
        if (!socket) return;

        const newhandler = (conversation: FullConversationType) => {
            setitems((current) => {
                if (current.some((c) => c.id === conversation.id)) {
                    return current;
                }
                return [conversation, ...current]
            })
        }
        // New message: show it as the preview and move that conversation to the top.
        const messagehandler = (message: FullMessageType) => {
            setitems((current) => {
                const index = current.findIndex((c) => c.id === message.conversationId)
                if (index === -1) return current
                const updated = { ...current[index], messages: [message], lastMessageAt: message.createdAt }
                return [updated, ...current.filter((_, i) => i !== index)]
            })
        }
        // "Seen" changed on a message: refresh the preview if it is the one being shown.
        const updatehandler = (message: FullMessageType) => {
            setitems((current) => current.map((c) =>
                c.id === message.conversationId && c.messages[c.messages.length - 1]?.id === message.id
                    ? { ...c, messages: [message] }
                    : c
            ))
        }
        const removehandler = ({ id }: { id: string }) => {
            setitems((current) => current.filter((c) => c.id !== id))
            if (conversationId === id) {
                router.push('/conversations')
            }
        }
        socket.on('conversation:new', newhandler)
        socket.on('message:new', messagehandler)
        socket.on('message:update', updatehandler)
        socket.on('conversation:remove', removehandler)

        return () => {
            socket.off('conversation:new', newhandler)
            socket.off('message:new', messagehandler)
            socket.off('message:update', updatehandler)
            socket.off('conversation:remove', removehandler)
        }
    }, [conversationId, router])

    return (
        <>
            <AlertDialog open={open} onOpenChange={setopen} >
                <GroupModel users={user} setOpen={setopen} />
                <aside className={clsx("fixed inset-y-0 pb-20 lg:pb-8 lg:left-20 lg:w-80 lg:block overflow-y-auto border-r border-gray-200  ", isOpen ? "hidden" : "block w-full left-0")}>
                    <div className="px-5">
                        <div className="flex justify-between mb-4 items-center">
                            <div className="text-2xl font-bold text-neutral-800 ">
                                Messages
                            </div>
                            <AlertDialogTrigger>
                                <div className="rounded-full p-2 bg-gray-100 text-gray-600 cursor-pointer hover:opacity-75 transition" >
                                    <MdOutlineGroupAdd size={20} />
                                </div>
                            </AlertDialogTrigger>
                        </div>
                        {items.map((item) => (
                            <ConversationBox key={item.id} data={item} selected={conversationId === item.id} />
                        ))}
                    </div>
                </aside>
            </AlertDialog >
        </>
    )
}

export default ConversationList