"use client"
import useConversation from "@/hooks/useConversation";
import { useConversations } from "@/context/ConversationsContext";
import DrawerToggle from "@/components/shell/DrawerToggle";
import useT from "@/hooks/useT";
import ConversationBox from "./ConversationBox";

/** One-to-one chats. Groups live in their own section (Groups). */
const ConversationList = () => {
    const t = useT()
    const { chats } = useConversations()
    const { conversationId } = useConversation()

    return (
        <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 px-5 pb-4 pt-4">
                <div className="text-2xl font-bold text-neutral-800">
                    {t("conv.messages")}
                </div>
                <DrawerToggle />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-20 lg:pb-4">
                {chats.map((item) => (
                    <ConversationBox key={item.id} data={item} selected={conversationId === item.id} />
                ))}
            </div>
        </div>
    )
}

export default ConversationList
