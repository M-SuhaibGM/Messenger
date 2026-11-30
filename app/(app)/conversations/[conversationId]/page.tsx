"use client"
import EmpityState from "@/components/ui/EmpityState";
import ConversationViewSkeleton from "@/components/skeletons/ConversationViewSkeleton";
import { useAuth } from "@/context/AuthContext";
import useConversation from "@/hooks/useConversation";
import useFetch from "@/hooks/useFetch";
import { conversationsApi } from "@/lib/api";
import Header from "./components/Header";
import Body from "./components/Body";
import Form from "./components/Form";

const ConversationView = ({ conversationId }: { conversationId: string }) => {
    const { user } = useAuth()
    // Conversation details and the latest messages load in parallel.
    const { data: conversation, error } = useFetch(() => conversationsApi.get(conversationId), [conversationId])
    const { data: page } = useFetch(() => conversationsApi.messages(conversationId), [conversationId])

    if (error) {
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
