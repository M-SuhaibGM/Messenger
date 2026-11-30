"use client"
import EmpityState from "@/components/ui/EmpityState";
import ConversationViewSkeleton from "@/components/skeletons/ConversationViewSkeleton";
import { useAuth } from "@/context/AuthContext";
import { useConversations } from "@/context/ConversationsContext";
import useConversation from "@/hooks/useConversation";
import useFetch from "@/hooks/useFetch";
import { conversationsApi } from "@/lib/api";
import Header from "./components/Header";
import Body from "./components/Body";
import Form from "./components/Form";

const ConversationView = ({ conversationId }: { conversationId: string }) => {
    const { user } = useAuth()
    const { chats, groups } = useConversations()
    // The list is already loaded: only ask the server when the conversation is not in it.
    const listed = chats.find((c) => c.id === conversationId) ?? groups.find((c) => c.id === conversationId)
    const { data: fetched, error } = useFetch(() => (listed ? Promise.resolve(null) : conversationsApi.get(conversationId)), [conversationId])
    const { data: page, error: pageError } = useFetch(() => conversationsApi.messages(conversationId), [conversationId])
    const conversation = listed ?? fetched

    if (error || pageError) {
        return (
            <div className="h-full">
                <EmpityState />
            </div>
        )
    }

    if (!conversation || !page || !user) {
        return <ConversationViewSkeleton />
    }

    return (
        <div className="h-full flex flex-col">
            <Header conversation={conversation} user={user} />
            <Body users={conversation.users} initialMessages={page.messages} initialHasMore={page.hasMore} />
            <Form />
        </div>
    )
}

const Page = () => {
    const { conversationId } = useConversation()
    // key => state is reset when switching conversations
    return <ConversationView key={conversationId} conversationId={conversationId} />
}

export default Page
