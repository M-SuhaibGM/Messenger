"use client";
import { useMemo } from "react";
import { FullConversationType, User } from "../types/index";
import { useAuth } from "@/context/AuthContext";

const useOtherUser = (conversation: FullConversationType | { users: User[] }) => {
    const { user: me } = useAuth();
    const otherUser = useMemo(() => {
        const otherUser = conversation.users.filter((user) => user.id !== me?.id)
        return otherUser[0];
    }, [me?.id, conversation.users])

    return otherUser;
}
export default useOtherUser
