"use client"
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import MobileItem from "./MobileItem";
import Avataar from "./Avataar";
import useConversation from "@/hooks/useConversation";
import useRoute from "@/hooks/useRoute"
import { useAuth } from "@/context/AuthContext";
import useT from "@/hooks/useT";

const MobileSidebar = () => {
    const routes = useRoute();
    const { isOpen } = useConversation();
    const { user } = useAuth();
    const pathname = usePathname();
    const t = useT();

    // Hidden inside a chat and on the create-group page (it has its own bottom bar).
    if (isOpen || pathname === "/groups/new") {
        return null
    }
    return (
        <div className="fixed justify-between w-full bottom-0 z-40 flex items-center bg-white border-t-[1px] lg:hidden" >
            {routes.map((item) => (
                <MobileItem key={item.href} href={item.href} label={item.label} icon={item.icons} active={item.active} badge={item.badge} />
            ))}
            {user && (
                <Link
                    href="/profile"
                    aria-label={t("nav.profile")}
                    className={clsx("flex items-center justify-center p-3 pt-3.5 hover:bg-gray-100", pathname === "/profile" && "bg-gray-100")}
                >
                    <Avataar user={user} />
                </Link>
            )}
        </div>
    )
}

export default MobileSidebar
