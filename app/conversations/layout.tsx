"use client"
import { useEffect } from "react";
import toast from "react-hot-toast";
import AuthGuard from "@/components/ui/AuthGuard";
import LoadingModel from "@/components/ui/LoadingModel";
import Sidebar from "@/components/ui/Sidebar";
import useFetch from "@/hooks/useFetch";
import { conversationsApi, getErrorMessage, usersApi } from "@/lib/api";
import ConversationList from "./component/ConversationList";

const ConversationsShell = ({ children }: { children: React.ReactNode }) => {
    // Both requests run in parallel.
    const { data: conversations, error } = useFetch(conversationsApi.list)
    const { data: users } = useFetch(usersApi.list)

    useEffect(() => {
        if (error) toast.error(getErrorMessage(error, "Could not load conversations"))
    }, [error])

    if (!users || (!conversations && !error)) return <LoadingModel />

    return (
        <Sidebar>
            <div className="h-full">
                <ConversationList initialItems={conversations ?? []} user={users} />
                {children}
            </div>
        </Sidebar>
    )
}

export default function ConversationsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <AuthGuard>
            <ConversationsShell>{children}</ConversationsShell>
        </AuthGuard>
    )
}
