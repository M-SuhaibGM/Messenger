"use client"
import { useState } from "react"
import toast from "react-hot-toast"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import useFetch from "@/hooks/useFetch"
import useT from "@/hooks/useT"
import { authApi, getErrorMessage, usersApi } from "@/lib/api"
import type { Key } from "@/lib/i18n"
import { tokenStore } from "@/lib/tokenStore"
import { cn } from "@/lib/utils"

type Field = "current" | "next" | "confirm"

/** 0 = empty, 1 = weak, 2 = good, 3 = strong. Only a hint: the real rules are checked on submit and by the server. */
const strengthOf = (v: string) => {
    if (!v) return 0
    let score = 0
    if (v.length >= 8) score++
    if (v.length >= 12) score++
    if (/[a-z]/.test(v) && /[A-Z]/.test(v)) score++
    if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) score++
    return score <= 1 ? 1 : score <= 2 ? 2 : 3
}

const STRENGTH: { label: Key; bar: string }[] = [
    { label: "settings.password.strength.weak", bar: "bg-red-500" },
    { label: "settings.password.strength.good", bar: "bg-amber-500" },
    { label: "settings.password.strength.strong", bar: "bg-green-500" },
]

const PasswordSection = () => {
    const t = useT()
    const { data: security, loading, error: securityError } = useFetch(usersApi.security)
    const [values, setValues] = useState({ current: "", next: "", confirm: "" })
    const [errors, setErrors] = useState<Partial<Record<Field, Key | string>>>({})
    const [visible, setVisible] = useState<Partial<Record<Field, boolean>>>({})
    const [saving, setSaving] = useState(false)

    const set = (field: Field) => (e: React.ChangeEvent<HTMLInputElement>) => {
        setValues((v) => ({ ...v, [field]: e.target.value }))
        if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }))
    }

    const validate = () => {
        const next: Partial<Record<Field, Key>> = {}
        if (!values.current) next.current = "settings.password.error.required"
        if (!values.next) next.next = "settings.password.error.required"
        else if (values.next.length < 8) next.next = "settings.password.error.min"
        else if (values.next.length > 128) next.next = "settings.password.error.max"
        else if (!/[A-Za-z]/.test(values.next) || !/\d/.test(values.next)) next.next = "settings.password.error.letterNumber"
        else if (values.next === values.current) next.next = "settings.password.error.same"
        if (values.confirm !== values.next) next.confirm = "settings.password.error.mismatch"
        setErrors(next)
        return Object.keys(next).length === 0
    }

    const onSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!validate()) return
        setSaving(true)
        try {
            await authApi.changePassword({ currentPassword: values.current, newPassword: values.next, refreshToken: tokenStore.getRefresh() })
            toast.success(t("settings.password.success"))
            setValues({ current: "", next: "", confirm: "" })
            setErrors({})
        } catch (error) {
            // The server's message (English) goes under the field it is about.
            const message = getErrorMessage(error)
            if (/current password/i.test(message)) setErrors({ current: "settings.password.error.wrong" })
            else toast.error(message)
        } finally {
            setSaving(false)
        }
    }

    const strength = strengthOf(values.next)
    const errorText = (field: Field) => (errors[field] ? (String(errors[field]).startsWith("settings.") ? t(errors[field] as Key) : String(errors[field])) : null)

    const renderField = (field: Field, label: Key, autoComplete: string) => (
        <div className="space-y-1">
            <Label htmlFor={`pw-${field}`}>{t(label)}</Label>
            <div className="relative">
                <Input
                    id={`pw-${field}`}
                    type={visible[field] ? "text" : "password"}
                    value={values[field]}
                    onChange={set(field)}
                    autoComplete={autoComplete}
                    maxLength={128}
                    aria-invalid={!!errors[field]}
                    className={cn("pe-10", errors[field] && "border-red-500")}
                />
                <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setVisible((v) => ({ ...v, [field]: !v[field] }))}
                    aria-label={t(visible[field] ? "settings.password.hide" : "settings.password.show")}
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                    {visible[field] ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
            </div>
            {errors[field] && <p role="alert" className="text-xs text-red-600">{errorText(field)}</p>}
        </div>
    )

    return (
        <section id="security" className="scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">{t("settings.password.title")}</h2>

            {loading ? (
                <p className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                    <Loader2 className="h-4 w-4 animate-spin" /> {t("settings.password.loading")}
                </p>
            ) : securityError || !security ? (
                <p role="alert" className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-600">{getErrorMessage(securityError)}</p>
            ) : !security.hasPassword ? (
                <p className="mt-2 rounded-lg bg-gray-100 p-3 text-sm text-gray-700">{t("settings.password.google")}</p>
            ) : (
                <>
                    <p className="text-sm text-gray-500">{t("settings.password.desc")}</p>
                    <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
                        {renderField("current", "settings.password.current", "current-password")}
                        <div>
                            {renderField("next", "settings.password.new", "new-password")}
                            {strength > 0 && (
                                <div className="mt-2 flex items-center gap-2" aria-live="polite">
                                    <div className="flex flex-1 gap-1">
                                        {[1, 2, 3].map((n) => (
                                            <span key={n} className={cn("h-1.5 flex-1 rounded-full", n <= strength ? STRENGTH[strength - 1].bar : "bg-gray-200")} />
                                        ))}
                                    </div>
                                    <span className="text-xs text-gray-500">{t(STRENGTH[strength - 1].label)}</span>
                                </div>
                            )}
                        </div>
                        {renderField("confirm", "settings.password.confirm", "new-password")}
                        <div className="flex justify-end">
                            <button
                                type="submit"
                                disabled={saving}
                                className="inline-flex min-w-40 items-center justify-center rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : t("settings.password.submit")}
                            </button>
                        </div>
                    </form>
                </>
            )}
        </section>
    )
}

export default PasswordSection
