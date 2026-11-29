"use client"
import { FormEvent, useMemo, useState } from "react"
import toast from "react-hot-toast"
import { Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useContacts } from "@/context/ContactsContext"
import useInviteAction from "@/hooks/useInviteAction"
import { getErrorMessage } from "@/lib/api"
import { ago, personOf } from "@/lib/invites"
import { parseInviteTarget } from "@/lib/validation"
import InviteRow, { outlineBtn, primaryBtn } from "./components/InviteRow"

const Stat = ({ label, value, tone }: { label: string; value: number; tone: string }) => (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <p className={`text-2xl font-bold ${tone}`}>{value}</p>
        <p className="mt-0.5 text-xs font-medium text-gray-500">{label}</p>
    </div>
)

/**
 * Invite page: send an invite by email or username, see how your invites are doing, and answer the ones waiting
 * for you. The full lists (pending / accepted / declined) and username search live in the side panel.
 */
const InvitePage = () => {
    const { received, sent, sendInvite, acceptInvite, declineInvite } = useContacts()
    const { busyId, run } = useInviteAction()
    const [value, setValue] = useState("")
    const [error, setError] = useState("")
    const [sending, setSending] = useState(false)

    const stats = useMemo(() => {
        const all = [...received, ...sent]
        const count = (status: string) => all.filter((i) => i.status === status).length
        return {
            waiting: received.filter((i) => i.status === "PENDING").length,
            sent: sent.filter((i) => i.status === "PENDING").length,
            accepted: count("ACCEPTED"),
            declined: count("DECLINED"),
        }
    }, [received, sent])
    const waiting = received.filter((i) => i.status === "PENDING")

    const handleSend = async (e: FormEvent) => {
        e.preventDefault()
        const parsed = parseInviteTarget(value)
        if ("error" in parsed) return void setError(parsed.error)

        setError("")
        setSending(true)
        try {
            await sendInvite(parsed.target)
            toast.success("Invite sent")
            setValue("")
        } catch (err) {
            setError(getErrorMessage(err))
        } finally {
            setSending(false)
        }
    }

    return (
        <div className="h-full overflow-y-auto bg-gray-50 pb-24 lg:pb-8">
            <div className="mx-auto max-w-2xl px-4 sm:px-6">
                <h1 className="mt-6 text-2xl font-bold text-gray-900">Invite people</h1>
                <p className="mt-1 text-sm text-gray-500">
                    You can only chat with people in your invite list. Invite someone by email or username; once they accept, they appear in People.
                    Search usernames and follow all your invites in the side panel.
                </p>

                <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <form onSubmit={handleSend} noValidate>
                        <Label htmlFor="invite-target">Email or username</Label>
                        <div className="mt-1 flex flex-col gap-3 sm:flex-row">
                            <Input
                                id="invite-target"
                                autoComplete="off"
                                autoCapitalize="none"
                                spellCheck={false}
                                placeholder="friend@example.com or @username"
                                value={value}
                                onChange={(e) => { setValue(e.target.value); if (error) setError("") }}
                                aria-invalid={!!error}
                                aria-describedby={error ? "invite-error" : undefined}
                            />
                            <button
                                type="submit"
                                disabled={sending || !value.trim()}
                                className="inline-flex min-w-32 items-center justify-center rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send invite"}
                            </button>
                        </div>
                        {error && <p id="invite-error" role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
                    </form>
                </section>

                <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Invite summary">
                    <Stat label="Waiting for you" value={stats.waiting} tone="text-red-600" />
                    <Stat label="Sent, pending" value={stats.sent} tone="text-amber-600" />
                    <Stat label="Accepted" value={stats.accepted} tone="text-green-600" />
                    <Stat label="Declined" value={stats.declined} tone="text-gray-700" />
                </section>

                <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900">Waiting for your answer</h2>
                    <p className="text-sm text-gray-500">People who want to chat with you.</p>

                    {waiting.length === 0 ? (
                        <p className="mt-4 text-sm text-gray-500">No pending invites.</p>
                    ) : (
                        <ul className="mt-4 divide-y divide-gray-100">
                            {waiting.map((invite) => (
                                <InviteRow key={invite.id} {...personOf(invite)} detail={`${invite.user?.email ?? invite.email} · ${ago(invite.createdAt)}`}>
                                    <button
                                        type="button"
                                        disabled={busyId === invite.id}
                                        className={primaryBtn}
                                        onClick={() => run(invite.id, () => acceptInvite(invite.id), "Invite accepted")}
                                    >
                                        Accept
                                    </button>
                                    <button
                                        type="button"
                                        disabled={busyId === invite.id}
                                        className={outlineBtn}
                                        onClick={() => run(invite.id, () => declineInvite(invite.id), "Invite declined")}
                                    >
                                        Decline
                                    </button>
                                </InviteRow>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </div>
    )
}

export default InvitePage
