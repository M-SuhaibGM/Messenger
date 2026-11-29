"use client"
import { useAuth } from "@/context/AuthContext"
import DesktopSidebar from "./DesktopSidebar"
import MobileSidebar from "./MobileSidebar"

const Sidebar = ({ children }: { children: React.ReactNode }) => {
    const { user } = useAuth()
    return (
        <div className="h-full">
            {user && <DesktopSidebar currentuser={user} />}
            <MobileSidebar />
            <main className="lg:pl-20 h-full">
                {children}
            </main>
        </div>
    )
}

export default Sidebar
