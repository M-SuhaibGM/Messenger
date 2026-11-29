"use client"
import { useState } from "react"
import Link from "next/link"
import { useForm } from "react-hook-form"
import toast from "react-hot-toast"
import { authApi, getErrorMessage } from "@/lib/api"
import { makeRules } from "@/lib/validation"
import useT from "@/hooks/useT"
import AuthTitle from "@/components/ui/AuthTitle"
import AuthLayout from "@/components/ui/AuthLayout"
import AuthField from "@/components/ui/AuthField"
import PrimaryButton from "@/components/ui/PrimaryButton"

export default function ForgotPasswordPage() {
  const t = useT()
  const rules = makeRules(t)
  const [loading, setLoading] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors } } = useForm<{ email: string }>({ mode: "onTouched" })

  const onSubmit = async ({ email }: { email: string }) => {
    setLoading(true)
    try {
      await authApi.forgotPassword(email.trim())
      setSentTo(email.trim())
    } catch (error) {
      toast.error(getErrorMessage(error, t("auth.forgot.failed")))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title={<AuthTitle id="forgot" />}
      subtitle={t("auth.forgot.sub")}
    >
      {sentTo ? (
        <div className="rounded-xl bg-blue-50 p-4 text-sm text-gray-700" role="status">
          {t("auth.forgot.sentA")} <b>{sentTo}</b>{t("auth.forgot.sentB")}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <AuthField label={t("auth.email")} type="email" autoComplete="email" placeholder={t("auth.emailPh")} error={errors.email?.message} {...register("email", rules.email)} />
          <PrimaryButton type="submit" loading={loading}>{t("auth.forgot.send")}</PrimaryButton>
        </form>
      )}
      <p className="mt-6 text-sm text-gray-600">
        <Link href="/" className="font-semibold text-[#0866ff] hover:underline">{t("auth.backLogin")}</Link>
      </p>
    </AuthLayout>
  )
}
