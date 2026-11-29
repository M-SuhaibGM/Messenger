"use client"
import { HiChat } from "react-icons/hi"
import { useAuth } from "@/context/AuthContext"

const Page = () => {
    const { user } = useAuth()
    const firstName = user?.name?.trim().split(/\s+/)[0]

    return (
        <div className="hidden lg:block lg:pl-80 h-full">
            <div className="h-full flex items-center justify-center bg-gradient-to-b from-sky-50 to-gray-100 px-8">
                <div className="flex max-w-md flex-col items-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-lg shadow-sky-500/30">
                        <HiChat className="h-8 w-8" />
                    </div>
                    <h1 className="mt-6 text-3xl font-bold tracking-tight text-gray-900">
                        Welcome{firstName ? `, ${firstName}` : ""}
                    </h1>
                    <p className="mt-2 text-base text-gray-600">
                        Pick someone from the list to start a conversation.
                    </p>
                </div>
            </div>
        </div>
    )
}

export default Page
