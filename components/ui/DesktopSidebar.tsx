"use client"
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import DisktopItem from "./DisktopItem"
import useRoute from "@/hooks/useRoute"
import { User } from "@/types/index";
import Avataar from "./Avataar";

interface Props {
  currentuser: User;
}
const DesktopSidebar = ({ currentuser }: Props) => {
  const routes = useRoute();
  const pathname = usePathname();

  return (
    <div className="hidden lg:fixed lg:inset-y-0 lg:z-40 lg:flex lg:w-20
    lg:left-0 lg:flex-col
    lg:overflow-y-auto lg:bg-white lg:border-r-[1px]
    justify-between">
      <nav className="flex mt-4 justify-between flex-col">
        <ul role="list" className="flex flex-col items-center space-y-1">
          {routes.map((item) => (
            <DisktopItem key={item.href} href={item.href} label={item.label} icon={item.icons} active={item.active} />
          ))}
        </ul>
      </nav>
      <nav className="mt-4 flex flex-col justify-between items-center">
        <Link
          href="/profile"
          aria-label="Your profile"
          title="Your profile"
          className={clsx("mb-2 rounded-full p-1 ring-2 ring-transparent transition hover:ring-sky-200", pathname === "/profile" && "ring-sky-500 hover:ring-sky-500")}
        >
          <Avataar user={currentuser} />
        </Link>
      </nav>
    </div>
  )
}

export default DesktopSidebar
