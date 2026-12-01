"use client"
import Link from "next/link"
import { HiChat } from "react-icons/hi"
import { useContacts } from "@/context/ContactsContext"
import useT from "@/hooks/useT"

const Page = () => {
    const { contacts } = useContacts()
    const t = useT()

    return (
        <div className="hidden lg:block h-full">
            <div className="h-full flex items-center justify-center bg-gray-100 px-8">
                <div className="flex max-w-md flex-col items-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border bg-white text-sky-700">
                        <HiChat className="h-8 w-8" />
                    </div>
                    <h1 className="mt-6 text-3xl font-semibold tracking-tight text-gray-900">
                        {t("nav.people")}
                    </h1>
                    {contacts.length > 0 ? (
                        <p className="mt-2 text-base text-gray-600">
                            {t("people.pick")}
                        </p>
                    ) : (
                        <>
                            <p className="mt-2 text-base text-gray-600">
                                {t("people.emptyHome")}
                            </p>
                            <Link
                                href="/invite"
                                className="mt-5 rounded-full bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700"
                            >
                                {t("people.inviteSomeone")}
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}

export default Page
