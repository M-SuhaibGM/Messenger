"use client"
import { ClipLoader } from "react-spinners";
import EmpityState from "@/components/ui/EmpityState";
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
            <div className="lg:pl-80 h-full">
                <div className="h-full">
                    <EmpityState />
                </div>
            </div>
        )
    }

    if (!conversation || !page || !user) {
        return (
            <div className="lg:pl-80 h-full flex items-center justify-center">
                <ClipLoader size={32} color="#0284C7" />
            </div>
        )
    }

    return (
        <div className="lg:pl-80 h-full">
            <div className="h-full flex flex-col">
                <Header conversation={conversation} user={user} />
                <Body initialMessages={page.messages} initialHasMore={page.hasMore} />
                <Form />
            </div>
        </div>
    )
}

const Page = () => {
    const { conversationId } = useConversation()
    // key => state is reset when switching conversations
    return <ConversationView key={conversationId} conversationId={conversationId} />
}

export default Page
