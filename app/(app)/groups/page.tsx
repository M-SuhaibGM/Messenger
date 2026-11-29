"use client"
import Link from "next/link"
import { HiUserGroup } from "react-icons/hi2"
import { useConversations } from "@/context/ConversationsContext"
import { createGroupBtn } from "./components/GroupList"

const Page = () => {
    const { groups } = useConversations()

    return (
        <div className="hidden h-full lg:block">
            <div className="flex h-full items-center justify-center bg-gradient-to-b from-sky-50 to-gray-100 px-8">
                <div className="flex max-w-md flex-col items-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-lg shadow-sky-500/30">
                        <HiUserGroup className="h-8 w-8" />
                    </div>
                    <h1 className="mt-6 text-3xl font-bold tracking-tight text-gray-900">Groups</h1>
                    <p className="mt-2 text-base text-gray-600">
                        {groups.length > 0
                            ? "Pick a group from the list, or start a new one."
                            : "Chat with several friends at once. Groups need at least 3 people, including you."}
                    </p>
                    <Link href="/groups/new" className={`mt-5 ${createGroupBtn}`}>
                        Create group with friends
                    </Link>
                </div>
            </div>
        </div>
    )
}

export default Page
