import { ReactNode } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface Props {
    name: string
    username?: string | null
    image?: string | null
    /** Second line: status and time, e.g. "Invite sent 2 hours ago". */
    detail?: string
    /** Buttons / status chip on the right. */
    children?: ReactNode
}

/** One person with their invite actions; shared by the sidebar and the Invite page. */
const InviteRow = ({ name, username, image, detail, children }: Props) => (
    <li className="flex items-center gap-3 rounded-lg px-1 py-2.5">
        <Avatar className="h-10 w-10">
            {image && <AvatarImage src={image} className="object-cover" />}
            <AvatarFallback className="bg-sky-100 text-sm font-semibold uppercase text-sky-700">{name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-gray-900">{name}</p>
            {username && <p className="truncate text-xs text-sky-700">@{username}</p>}
            {detail && <p className="truncate text-xs text-gray-500">{detail}</p>}
        </div>
        {children && <div className="flex shrink-0 items-center gap-1.5">{children}</div>}
    </li>
)

export const primaryBtn =
    "rounded-full bg-sky-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
export const outlineBtn =
    "rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"

const CHIP_STYLES = {
    amber: "bg-amber-50 text-amber-700",
    green: "bg-green-50 text-green-700",
    red: "bg-red-50 text-red-700",
} as const

export const StatusChip = ({ tone, children }: { tone: keyof typeof CHIP_STYLES; children: ReactNode }) => (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${CHIP_STYLES[tone]}`}>{children}</span>
)

export default InviteRow
