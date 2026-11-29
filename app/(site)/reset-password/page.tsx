"use client"
import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import toast from "react-hot-toast"
import { authApi, getErrorMessage } from "@/lib/api"
import { makeRules, matchesPassword } from "@/lib/validation"
import useT from "@/hooks/useT"
import AuthTitle from "@/components/ui/AuthTitle"
import AuthLayout from "@/components/ui/AuthLayout"
import AuthField from "@/components/ui/AuthField"
import PrimaryButton from "@/components/ui/PrimaryButton"

interface ResetForm { password: string; confirm: string }

function ResetForm() {
  const token = useSearchParams().get("token")
  const router = useRouter()
  const t = useT()
  const rules = makeRules(t)
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, getValues, formState: { errors } } = useForm<ResetForm>({ mode: "onTouched" })

  if (!token) {
    return (
      <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700" role="alert">
        {t("auth.reset.incomplete")} <Link href="/forgot-password" className="font-semibold underline">{t("auth.reset.requestNew")}</Link>
      </div>
    )
  }

  const onSubmit = async ({ password }: ResetForm) => {
    setLoading(true)
    try {
      await authApi.resetPassword({ token, password })
      toast.success(t("auth.reset.done"))
      router.replace("/")
    } catch (error) {
      toast.error(getErrorMessage(error, t("auth.reset.failed")))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <AuthField label={t("auth.reset.newPw")} type="password" autoComplete="new-password" placeholder={t("auth.newPasswordPh")} error={errors.password?.message} {...register("password", rules.newPassword)} />
      <AuthField label={t("auth.reset.confirmNew")} type="password" autoComplete="new-password" placeholder={t("auth.confirmPh")} error={errors.confirm?.message} {...register("confirm", { ...rules.confirmPassword, validate: (v) => matchesPassword(getValues("password"), t("val.password.mismatch"))(v) })} />
      <PrimaryButton type="submit" loading={loading}>{t("auth.reset.submit")}</PrimaryButton>
    </form>
  )
}

export default function ResetPasswordPage() {
  const t = useT()
  return (
    <AuthLayout title={<AuthTitle id="reset" />} subtitle={t("auth.reset.sub")}>
      <Suspense>
        <ResetForm />
      </Suspense>
      <p className="mt-6 text-sm text-gray-600">
        <Link href="/" className="font-semibold text-[#0866ff] hover:underline">{t("auth.backLogin")}</Link>
      </p>
    </AuthLayout>
  )
}
