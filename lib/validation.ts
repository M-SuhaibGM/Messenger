import type { Key } from "@/lib/i18n"

/** Shared form rules (react-hook-form `rules`). Mirrors the backend limits so users see errors before submitting. */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const USERNAME_RE = /^[a-z0-9][a-z0-9_.]{1,28}[a-z0-9]$/

/**
 * One box for both ways of inviting: "name@mail.com" is an email, anything else (with or without a leading "@")
 * is a username. Errors are translation keys (pass them to `t`).
 */
export const parseInviteTarget = (raw: string): { target: { email: string } | { username: string } } | { error: Key } => {
    const value = raw.trim().toLowerCase()
    if (value.includes("@") && !value.startsWith("@")) {
        return EMAIL_RE.test(value) ? { target: { email: value } } : { error: "inv.errEmail" }
    }
    const username = value.replace(/^@/, "")
    return USERNAME_RE.test(username) ? { target: { username } } : { error: "inv.errTarget" }
}

type T = (key: Key) => string

/** react-hook-form rules with messages in the current language: `const rules = makeRules(useT())`. */
export const makeRules = (t: T) => ({
    name: {
        required: t("val.name.required"),
        validate: (v: string) => {
            const trimmed = v.trim()
            if (trimmed.length < 2) return t("val.name.min")
            if (trimmed.length > 80) return t("val.name.max")
            return true
        },
    },
    email: {
        required: t("val.email.required"),
        validate: (v: string) => EMAIL_RE.test(v.trim()) || t("val.email.invalid"),
    },
    /** Login only checks presence: existing accounts may predate the stronger signup rules. */
    loginPassword: { required: t("val.password.required") },
    newPassword: {
        required: t("val.password.required"),
        minLength: { value: 8, message: t("val.password.min") },
        maxLength: { value: 128, message: t("val.password.max") },
        validate: (v: string) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || t("val.password.letterNumber"),
    },
    confirmPassword: { required: t("val.confirm.required") },
})

export const matchesPassword = (password: string, message: string) => (v: string) => v === password || message
