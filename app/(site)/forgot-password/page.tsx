"use client"
import { useState } from "react"
import Link from "next/link"
import { useForm } from "react-hook-form"
import toast from "react-hot-toast"
import { authApi, getErrorMessage } from "@/lib/api"
import { rules } from "@/lib/validation"
import AuthLayout from "@/components/ui/AuthLayout"
import AuthField from "@/components/ui/AuthField"
import PrimaryButton from "@/components/ui/PrimaryButton"

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors } } = useForm<{ email: string }>({ mode: "onTouched" })

  const onSubmit = async ({ email }: { email: string }) => {
    setLoading(true)
    try {
      await authApi.forgotPassword(email.trim())
      setSentTo(email.trim())
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not send the reset email"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title={<>Forgot your <span className="text-[#0866ff]">password?</span></>}
      subtitle="Enter your email and we'll send you a link to reset it."
    >
      {sentTo ? (
        <div className="rounded-xl bg-blue-50 p-4 text-sm text-gray-700" role="status">
          If an account exists for <b>{sentTo}</b>, a reset link is on its way. Check your inbox (and spam folder). The link expires in 30 minutes.
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <AuthField label="Email" type="email" autoComplete="email" placeholder="Email address" error={errors.email?.message} {...register("email", rules.email)} />
          <PrimaryButton type="submit" loading={loading}>Send reset link</PrimaryButton>
        </form>
      )}
      <p className="mt-6 text-sm text-gray-600">
        <Link href="/" className="font-semibold text-[#0866ff] hover:underline">Back to log in</Link>
      </p>
    </AuthLayout>
  )
}
