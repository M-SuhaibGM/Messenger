"use client"
import { useEffect } from "react";
import toast from "react-hot-toast";
import AuthGuard from "@/components/ui/AuthGuard";
import LoadingModel from "@/components/ui/LoadingModel";
import Sidebar from "@/components/ui/Sidebar";
import useFetch from "@/hooks/useFetch";
import { getErrorMessage, usersApi } from "@/lib/api";
import UserList from "./components/UserList";

const UsersShell = ({ children }: { children: React.ReactNode }) => {
    const { data: users, error } = useFetch(usersApi.list)

    useEffect(() => {
        if (error) toast.error(getErrorMessage(error, "Could not load users"))
    }, [error])

    if (!users && !error) return <LoadingModel />

    return (
        <Sidebar>
            <div className="h-full">
                <UserList users={users ?? []} />
                {children}
            </div>
        </Sidebar>
    )
}

export default function UsersLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <AuthGuard>
            <UsersShell>{children}</UsersShell>
        </AuthGuard>
    )
}
