"use client"
import Link from "next/link"
import { HiChatBubbleLeftRight } from "react-icons/hi2"
import useT from "@/hooks/useT"
import { createGroupBtn } from "../groups/components/GroupList"

const Page = () => {
    const t = useT()

    return (
        <div className="hidden h-full lg:block">
            <div className="flex h-full items-center justify-center bg-gradient-to-b from-sky-50 to-gray-100 px-8">
                <div className="flex max-w-md flex-col items-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-lg shadow-sky-500/30">
                        <HiChatBubbleLeftRight className="h-8 w-8" />
                    </div>
                    <h1 className="mt-6 text-3xl font-bold tracking-tight text-gray-900">{t("conv.emptyTitle")}</h1>
                    <p className="mt-2 text-base text-gray-600">{t("conv.emptyDesc")}</p>
                    <Link href="/users" className={`mt-5 ${createGroupBtn}`}>
                        {t("conv.emptyBtn")}
                    </Link>
                </div>
            </div>
        </div>
    )
}

export default Page
