"use client"
import { PanelLeftClose } from "lucide-react"
import { useDrawer } from "@/context/DrawerContext"
import useT from "@/hooks/useT"

/** Close button shown in the header of the side drawer (desktop only). */
const DrawerToggle = () => {
    const { toggle } = useDrawer()
    const t = useT()
    return (
        <button
            type="button"
            onClick={toggle}
            aria-label={t("nav.closePanel")}
            title={t("nav.closePanel")}
            className="hidden rounded-full p-2 text-gray-500 transition hover:bg-gray-100 hover:text-black lg:block"
        >
            <PanelLeftClose size={20} className="rtl-flip" />
        </button>
    )
}

export default DrawerToggle
