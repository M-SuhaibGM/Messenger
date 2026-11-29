"use client"
import { PanelLeftClose } from "lucide-react"
import { useDrawer } from "@/context/DrawerContext"

/** Close button shown in the header of the side drawer (desktop only). */
const DrawerToggle = () => {
    const { toggle } = useDrawer()
    return (
        <button
            type="button"
            onClick={toggle}
            aria-label="Close side panel"
            title="Close side panel"
            className="hidden rounded-full p-2 text-gray-500 transition hover:bg-gray-100 hover:text-black lg:block"
        >
            <PanelLeftClose size={20} />
        </button>
    )
}

export default DrawerToggle
