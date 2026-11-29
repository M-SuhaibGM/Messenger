"use client"
import AuthGuard from "@/components/ui/AuthGuard";
import Sidebar from "@/components/ui/Sidebar";

export default function ProfileLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <AuthGuard>
            <Sidebar>{children}</Sidebar>
        </AuthGuard>
    )
}
