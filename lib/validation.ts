/** Shared form rules (react-hook-form `rules`). Mirrors the backend limits so users see errors before submitting. */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const USERNAME_RE = /^[a-z0-9][a-z0-9_.]{1,28}[a-z0-9]$/

/**
 * One box for both ways of inviting: "name@mail.com" is an email, anything else (with or without a leading "@")
 * is a username.
 */
export const parseInviteTarget = (raw: string): { target: { email: string } | { username: string } } | { error: string } => {
    const value = raw.trim().toLowerCase()
    if (value.includes("@") && !value.startsWith("@")) {
        return EMAIL_RE.test(value) ? { target: { email: value } } : { error: "Enter a valid email address" }
    }
    const username = value.replace(/^@/, "")
    return USERNAME_RE.test(username)
        ? { target: { username } }
        : { error: "Enter an email, or a username (3-30 letters, numbers, \"_\" or \".\")" }
}

export const rules = {
    name: {
        required: "Name is required",
        validate: (v: string) => {
            const t = v.trim()
            if (t.length < 2) return "Name must be at least 2 characters"
            if (t.length > 80) return "Name must be 80 characters or fewer"
            return true
        },
    },
    email: {
        required: "Email is required",
        validate: (v: string) => EMAIL_RE.test(v.trim()) || "Enter a valid email address",
    },
    /** Login only checks presence: existing accounts may predate the stronger signup rules. */
    loginPassword: { required: "Password is required" },
    newPassword: {
        required: "Password is required",
        minLength: { value: 8, message: "Password must be at least 8 characters" },
        maxLength: { value: 128, message: "Password must be 128 characters or fewer" },
        validate: (v: string) =>
            (/[A-Za-z]/.test(v) && /\d/.test(v)) || "Password must contain at least one letter and one number",
    },
}

export const matchesPassword = (password: string) => (v: string) => v === password || "Passwords do not match"
