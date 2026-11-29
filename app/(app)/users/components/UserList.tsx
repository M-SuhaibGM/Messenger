import { User } from "@/types/index"
import DrawerToggle from "@/components/shell/DrawerToggle"
import UserBox from "./UserBox"
interface Props {
    users: User[]
}

const UserList = ({ users }: Props) => {
    return (
        <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 px-5 py-4">
                <div className="text-2xl font-bold text-neutral-800">
                    People
                </div>
                <DrawerToggle />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-20 lg:pb-4">
                {
                    users.map((item) => (
                        <UserBox key={item.id} data={item} />
                    ))
                }
            </div>
        </div>
    )
}

export default UserList
