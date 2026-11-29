"use client"
import Link from "next/link"
import { useParams } from "next/navigation"
import clsx from "clsx"
import { Contact } from "@/types/index"
import Avataar from "@/components/ui/Avataar"

interface Props {
    data: Contact
}

/** One row in People. Clicking it opens that person's details page. */
const UserBox = ({ data }: Props) => {
    const params = useParams<{ userId?: string }>()
    const selected = params?.userId === data.id

    return (
        <Link
            href={`/users/${data.id}`}
            aria-current={selected ? "page" : undefined}
            className={clsx(
                "relative flex w-full items-center space-x-3 rounded-lg p-3 transition hover:bg-neutral-100",
                selected ? "bg-neutral-100" : "bg-white",
            )}
        >
            <Avataar user={data} />
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-900">{data.name}</p>
                <p className="truncate text-xs text-gray-500">{data.role || data.email}</p>
            </div>
        </Link>
    )
}

export default UserBox
