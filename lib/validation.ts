/** Shared form rules (react-hook-form `rules`). Mirrors the backend limits so users see errors before submitting. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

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
