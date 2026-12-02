import { User } from "@/types/index"
import { Avatar, AvatarImage } from "./avatar"
import useActiveList from "@/hooks/useActiveList"
import { avatarUrl } from "@/lib/media"


interface Props {
    user: User
}

const Avataar = ({ user }: Props) => {
    const { members } = useActiveList()
    const isActive = !!user?.id && members.includes(user.id);
    return (
        <div className="relative pb-3">
            <Avatar>
                <AvatarImage src={user?.image ? avatarUrl(user.image, 40) : "/user.png"} />
            </Avatar>
            {isActive && (
                <span className="absolute block rounded-full bg-green-500 ring-white top-0 end-0 h-2 w-2 md:h-3 md:w-3" />
            )}
        </div>
    )
}

export default Avataar