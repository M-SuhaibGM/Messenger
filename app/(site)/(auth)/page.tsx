"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import toast from "react-hot-toast"
import { useAuth } from "@/context/AuthContext"
import { getErrorMessage } from "@/lib/api"
import { makeRules } from "@/lib/validation"
import useT from "@/hooks/useT"
import AuthField from "@/components/ui/AuthField"
import PrimaryButton from "@/components/ui/PrimaryButton"
import GoogleSignIn from "@/components/ui/GoogleSignIn"

interface LoginForm { email: string; password: string }

export default function LoginPage() {
  const t = useT()
  const rules = makeRules(t)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const { status, login } = useAuth()
  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({ mode: "onTouched" })

  useEffect(() => {
    if (status === "authenticated") router.replace("/users")
  }, [status, router])

  const onSubmit = async ({ email, password }: LoginForm) => {
    setLoading(true)
    try {
      await login(email.trim(), password)
      toast.success(t("auth.loggedIn"))
    } catch (error) {
      toast.error(getErrorMessage(error, t("auth.invalid")))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <AuthField label={t("auth.email")} type="email" autoComplete="email" placeholder={t("auth.emailPh")} error={errors.email?.message} {...register("email", rules.email)} />
        <AuthField label={t("auth.password")} type="password" autoComplete="current-password" placeholder={t("auth.passwordPh")} error={errors.password?.message} {...register("password", rules.loginPassword)} />
        <div className="flex items-center gap-4">
          <PrimaryButton type="submit" loading={loading} className="!w-auto px-10">{t("auth.login")}</PrimaryButton>
          <Link href="/forgot-password" className="text-sm font-medium text-[#0866ff] hover:underline">{t("auth.forgotLink")}</Link>
        </div>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-gray-400">
        <span className="h-px flex-1 bg-gray-200" />{t("auth.or")}<span className="h-px flex-1 bg-gray-200" />
      </div>
      <GoogleSignIn text="signin_with" />

      <p className="mt-6 text-sm text-gray-600">
        {t("auth.noAccount")} <Link href="/register" className="font-semibold text-[#0866ff] hover:underline">{t("auth.createOne")}</Link>
      </p>
    </>
  )
}
