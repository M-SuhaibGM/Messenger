"use client"
import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import toast from "react-hot-toast"
import { authApi, getErrorMessage } from "@/lib/api"
import { matchesPassword, rules } from "@/lib/validation"
import AuthLayout from "@/components/ui/AuthLayout"
import AuthField from "@/components/ui/AuthField"
import PrimaryButton from "@/components/ui/PrimaryButton"

interface ResetForm { password: string; confirm: string }

function ResetForm() {
  const token = useSearchParams().get("token")
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, getValues, formState: { errors } } = useForm<ResetForm>({ mode: "onTouched" })

  if (!token) {
    return (
      <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700" role="alert">
        This reset link is incomplete. <Link href="/forgot-password" className="font-semibold underline">Request a new one</Link>.
      </div>
    )
  }

  const onSubmit = async ({ password }: ResetForm) => {
    setLoading(true)
    try {
      await authApi.resetPassword({ token, password })
      toast.success("Password updated. Please log in.")
      router.replace("/")
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not reset the password"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <AuthField label="New password" type="password" autoComplete="new-password" placeholder="At least 8 characters, with a letter and a number" error={errors.password?.message} {...register("password", rules.newPassword)} />
      <AuthField label="Confirm new password" type="password" autoComplete="new-password" placeholder="Re-enter password" error={errors.confirm?.message} {...register("confirm", { required: "Please confirm your password", validate: (v) => matchesPassword(getValues("password"))(v) })} />
      <PrimaryButton type="submit" loading={loading}>Reset password</PrimaryButton>
    </form>
  )
}

export default function ResetPasswordPage() {
  return (
    <AuthLayout title={<>Choose a new <span className="text-[#0866ff]">password</span></>} subtitle="Pick something you haven't used before.">
      <Suspense>
        <ResetForm />
      </Suspense>
      <p className="mt-6 text-sm text-gray-600">
        <Link href="/" className="font-semibold text-[#0866ff] hover:underline">Back to log in</Link>
      </p>
    </AuthLayout>
  )
}
