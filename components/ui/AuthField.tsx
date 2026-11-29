"use client"
import { forwardRef, InputHTMLAttributes, useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import useT from "@/hooks/useT"

interface Props extends InputHTMLAttributes<HTMLInputElement> {
    label: string
    error?: string
}

/** Rounded grey input with a label, inline error text and (for type="password") a show/hide toggle. */
const AuthField = forwardRef<HTMLInputElement, Props>(({ label, error, type, id, className = "", ...rest }, ref) => {
    const t = useT()
    const [visible, setVisible] = useState(false)
    const isPassword = type === "password"
    const inputId = id ?? rest.name
    return (
        <div>
            <label htmlFor={inputId} className="mb-1 block text-sm font-medium text-gray-700">{label}</label>
            <div className="relative">
                <input
                    ref={ref}
                    id={inputId}
                    type={isPassword && visible ? "text" : type}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${inputId}-error` : undefined}
                    className={`h-12 w-full rounded-xl border bg-gray-100 px-4 text-base outline-none transition placeholder:text-gray-500 focus:border-[#0866ff] focus:bg-white focus:ring-2 focus:ring-[#0866ff]/20 disabled:opacity-60 ${error ? "border-red-500" : "border-transparent"} ${isPassword ? "pe-12" : ""} ${className}`}
                    {...rest}
                />
                {isPassword && (
                    <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setVisible((v) => !v)}
                        aria-label={t(visible ? "settings.password.hide" : "settings.password.show")}
                        className="absolute end-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                        {visible ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                )}
            </div>
            {error && <p id={`${inputId}-error`} role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
        </div>
    )
})
AuthField.displayName = "AuthField"

export default AuthField
