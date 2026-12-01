"use client"
import Image from "next/image"
import { Users } from "lucide-react"

interface Props {
    /** The group's own photo. Without it, a default group avatar is shown. */
    image?: string | null
}

const AvatarGroup = ({ image }: Props) => (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-200 text-gray-500">
        {image ? <Image fill sizes="48px" src={image} className="object-cover" alt="" /> : <Users size={24} />}
    </div>
)

export default AvatarGroup
