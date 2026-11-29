import AuthGuard from "@/components/ui/AuthGuard"
import AppShell from "@/components/shell/AppShell"

/** One layout for conversations, users and profile: the rail and drawer stay mounted between pages. */
export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <AuthGuard>
            <AppShell>{children}</AppShell>
        </AuthGuard>
    )
}
