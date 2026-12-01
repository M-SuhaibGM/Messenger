import { ButtonHTMLAttributes } from "react"
import { Loader2 } from "lucide-react"

const PrimaryButton = ({ loading, children, className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) => (
    <button
        {...rest}
        disabled={loading || rest.disabled}
        className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-base font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
        {children}
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
    </button>
)

export default PrimaryButton
