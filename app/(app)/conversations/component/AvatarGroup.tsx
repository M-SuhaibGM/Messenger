"use client"
import { User } from "@/types/index"
import Image from "next/image"

interface Props {
    users: User[]
    /** The group's own photo. Without it, a collage of the first members is drawn. */
    image?: string | null
}

const AvatarGroup = ({ users, image }: Props) => {
    if (image) {
        return (
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-gray-300">
                <Image fill sizes="48px" src={image} className="object-cover" alt="" />
            </div>
        )
    }
    const sliceUser = users?.slice(0, 3)
    const positionMap = {
        0: "left-[14px] top-[2px] ",
        1: "bottom-[4px] left-[4px]",
        2: "right-[4px] bottom-[4px]"
    }
    return (
        <div className="relative h-12 w-12  rounded-full bg-gray-300">
            {sliceUser?.map((user, index) => (
                <div key={user.id} className={`absolute inline-block rounded-full overflow-hidden h-[21px] w-[21px] ${positionMap[index as keyof typeof positionMap]} `}>
                    <Image fill src={user.image || "/user.png"} className="border rounded-full  " alt="Avatar" />
                </div>
            ))}
        </div>
    )
}

export default AvatarGroup