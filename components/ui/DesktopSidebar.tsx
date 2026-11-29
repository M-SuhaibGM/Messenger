"use client"
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { PanelLeftOpen } from "lucide-react";
import DisktopItem from "./DisktopItem"
import useRoute from "@/hooks/useRoute"
import { useAuth } from "@/context/AuthContext";
import { useDrawer } from "@/context/DrawerContext";
import useT from "@/hooks/useT";
import Avataar from "./Avataar";

/** The narrow app rail on the left: drawer toggle, main navigation and your profile. */
const DesktopSidebar = () => {
  const routes = useRoute();
  const pathname = usePathname();
  const { user } = useAuth();
  const { open, toggle } = useDrawer();
  const t = useT();

  return (
    <div className="hidden h-full w-20 shrink-0 flex-col justify-between overflow-y-auto border-e bg-white lg:flex">
      <nav className="mt-4 flex flex-col items-center">
        {/* Only shown while the drawer is closed; when open, the drawer header has its own close button. */}
        {!open && (
          <button
            type="button"
            onClick={toggle}
            aria-label={t("nav.openPanel")}
            aria-expanded={false}
            aria-controls="side-panel"
            title={t("nav.openPanel")}
            className="mb-3 rounded-md p-3 text-gray-500 transition hover:bg-gray-100 hover:text-black"
          >
            <PanelLeftOpen className="rtl-flip h-6 w-6" />
          </button>
        )}
        <ul role="list" className="flex flex-col items-center space-y-1">
          {routes.map((item) => (
            <DisktopItem key={item.href} href={item.href} label={item.label} icon={item.icons} active={item.active} badge={item.badge} />
          ))}
        </ul>
      </nav>
      <nav className="mt-4 flex flex-col items-center justify-between">
        {user && (
          <Link
            href="/profile"
            aria-label={t("nav.profile")}
            title={t("nav.profile")}
            className={clsx("mb-2 rounded-full p-1 ring-2 ring-transparent transition hover:ring-sky-200", pathname === "/profile" && "ring-sky-500 hover:ring-sky-500")}
          >
            <Avataar user={user} />
          </Link>
        )}
      </nav>
    </div>
  )
}

export default DesktopSidebar
