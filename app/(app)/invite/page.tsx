"use client"
import { FormEvent, useState } from "react"
import toast from "react-hot-toast"
import { formatDistanceToNow } from "date-fns"
import { Loader2, Mail } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useContacts } from "@/context/ContactsContext"
import { getErrorMessage } from "@/lib/api"
import { rules } from "@/lib/validation"
import type { Invite } from "@/types/index"

const ago = (iso: string) => `${formatDistanceToNow(new Date(iso), { addSuffix: true })}`

const PersonAvatar = ({ invite }: { invite: Invite }) => (
    <Avatar className="h-11 w-11">
        {invite.user?.image && <AvatarImage src={invite.user.image} className="object-cover" />}
        <AvatarFallback className="bg-sky-100 text-sky-700">
            <Mail className="h-5 w-5" />
        </AvatarFallback>
    </Avatar>
)

const InvitePage = () => {
    const { received, sent, sendInvite, acceptInvite, removeInvite } = useContacts()
    const [email, setEmail] = useState("")
    const [error, setError] = useState("")
    const [sending, setSending] = useState(false)
    const [busyId, setBusyId] = useState<string | null>(null)

    const handleSend = async (e: FormEvent) => {
        e.preventDefault()
        const value = email.trim()
        const check = rules.email.validate(value)
        if (check !== true) return void setError(check)

        setError("")
        setSending(true)
        try {
            await sendInvite(value)
            toast.success(`Invite sent to ${value.toLowerCase()}`)
            setEmail("")
        } catch (err) {
            setError(getErrorMessage(err))
        } finally {
            setSending(false)
        }
    }

    const act = async (id: string, action: () => Promise<void>, success: string) => {
        setBusyId(id)
        try {
            await action()
            toast.success(success)
        } catch (err) {
            toast.error(getErrorMessage(err))
        } finally {
            setBusyId(null)
        }
    }

    return (
        <div className="h-full overflow-y-auto bg-gray-50 pb-24 lg:pb-8">
            <div className="mx-auto max-w-2xl px-4 sm:px-6">
                <h1 className="mt-6 text-2xl font-bold text-gray-900">Invite people</h1>
                <p className="mt-1 text-sm text-gray-500">
                    You can only chat with people in your invite list. Invite someone by email; once they accept, they appear in People.
                </p>

                <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <form onSubmit={handleSend} noValidate>
                        <Label htmlFor="invite-email">Email address</Label>
                        <div className="mt-1 flex flex-col gap-3 sm:flex-row">
                            <Input
                                id="invite-email"
                                type="email"
                                autoComplete="off"
                                placeholder="friend@example.com"
                                value={email}
                                onChange={(e) => { setEmail(e.target.value); if (error) setError("") }}
                                aria-invalid={!!error}
                                aria-describedby={error ? "invite-error" : undefined}
                            />
                            <button
                                type="submit"
                                disabled={sending || !email.trim()}
                                className="inline-flex min-w-32 items-center justify-center rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send invite"}
                            </button>
                        </div>
                        {error && <p id="invite-error" role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
                    </form>
                </section>

                <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900">Invites for you</h2>
                    <p className="text-sm text-gray-500">People who want to chat with you.</p>

                    {received.length === 0 ? (
                        <p className="mt-4 text-sm text-gray-500">No pending invites.</p>
                    ) : (
                        <ul className="mt-4 divide-y divide-gray-100">
                            {received.map((invite) => (
                                <li key={invite.id} className="flex flex-wrap items-center gap-3 py-3">
                                    <PersonAvatar invite={invite} />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium text-gray-900">{invite.user?.name ?? invite.email}</p>
                                        <p className="truncate text-xs text-gray-500">{invite.user?.email ?? invite.email} · {ago(invite.createdAt)}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            disabled={busyId === invite.id}
                                            onClick={() => act(invite.id, () => acceptInvite(invite.id), "Invite accepted")}
                                            className="rounded-full bg-sky-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
                                        >
                                            Accept
                                        </button>
                                        <button
                                            type="button"
                                            disabled={busyId === invite.id}
                                            onClick={() => act(invite.id, () => removeInvite(invite.id), "Invite declined")}
                                            className="rounded-full border border-gray-300 px-4 py-1.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
                                        >
                                            Decline
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900">Invites you sent</h2>
                    <p className="text-sm text-gray-500">Waiting for an answer, or already accepted.</p>

                    {sent.length === 0 ? (
                        <p className="mt-4 text-sm text-gray-500">You haven&apos;t invited anyone yet.</p>
                    ) : (
                        <ul className="mt-4 divide-y divide-gray-100">
                            {sent.map((invite) => {
                                const accepted = invite.status === "ACCEPTED"
                                return (
                                    <li key={invite.id} className="flex flex-wrap items-center gap-3 py-3">
                                        <PersonAvatar invite={invite} />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-gray-900">{invite.user?.name ?? invite.email}</p>
                                            <p className="truncate text-xs text-gray-500">
                                                {invite.user ? `${invite.email} · ` : ""}
                                                {accepted && invite.acceptedAt ? `Accepted ${ago(invite.acceptedAt)}` : `Sent ${ago(invite.createdAt)}`}
                                            </p>
                                        </div>
                                        <span
                                            className={
                                                accepted
                                                    ? "rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700"
                                                    : "rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700"
                                            }
                                        >
                                            {accepted ? "Accepted" : "Pending"}
                                        </span>
                                        {!accepted && (
                                            <button
                                                type="button"
                                                disabled={busyId === invite.id}
                                                onClick={() => act(invite.id, () => removeInvite(invite.id), "Invite cancelled")}
                                                className="rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
                                            >
                                                Cancel
                                            </button>
                                        )}
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </section>
            </div>
        </div>
    )
}

export default InvitePage
