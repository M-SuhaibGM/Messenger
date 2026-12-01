"use client"
import Link from "next/link"
import { useContacts } from "@/context/ContactsContext"
import useT from "@/hooks/useT"

const ContactsSection = () => {
    const t = useT()
    const { contacts, pendingCount } = useContacts()

    return (
        <section id="contacts" className="scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">{t("settings.contacts.title")}</h2>
            <p className="text-sm text-gray-500">{t("settings.contacts.desc")}</p>

            <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-sky-50 p-4">
                    <p className="text-3xl font-semibold text-sky-700" data-testid="contacts-count">{contacts.length}</p>
                    <p className="mt-0.5 text-xs font-medium text-gray-600">{t("settings.contacts.count")}</p>
                </div>
                <div className="rounded-xl bg-gray-100 p-4">
                    <p className="text-3xl font-semibold text-gray-800">{pendingCount}</p>
                    <p className="mt-0.5 text-xs font-medium text-gray-600">{t("settings.contacts.waiting")}</p>
                </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/users" className="rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700">
                    {t("settings.contacts.view")}
                </Link>
                <Link href="/invite" className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-100">
                    {t("settings.contacts.invite")}
                </Link>
            </div>
        </section>
    )
}

export default ContactsSection
