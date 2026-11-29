"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import toast from "react-hot-toast"
import { useAuth } from "@/context/AuthContext"
import { getErrorMessage } from "@/lib/api"
import { makeRules, matchesPassword } from "@/lib/validation"
import useT from "@/hooks/useT"
import AuthField from "@/components/ui/AuthField"
import PrimaryButton from "@/components/ui/PrimaryButton"
import GoogleSignIn from "@/components/ui/GoogleSignIn"

interface RegisterForm { name: string; email: string; password: string; confirm: string }

export default function RegisterPage() {
  const t = useT()
  const rules = makeRules(t)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const { status, register: signUp } = useAuth()
  const { register, handleSubmit, getValues, formState: { errors } } = useForm<RegisterForm>({ mode: "onTouched" })

  useEffect(() => {
    if (status === "authenticated") router.replace("/users")
  }, [status, router])

  const onSubmit = async ({ name, email, password }: RegisterForm) => {
    setLoading(true)
    try {
      await signUp(name.trim(), email.trim(), password)
      toast.success(t("auth.created"))
    } catch (error) {
      toast.error(getErrorMessage(error, t("auth.createFailed")))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <AuthField label={t("auth.name")} autoComplete="name" placeholder={t("auth.namePh")} error={errors.name?.message} {...register("name", rules.name)} />
        <AuthField label={t("auth.email")} type="email" autoComplete="email" placeholder={t("auth.emailPh")} error={errors.email?.message} {...register("email", rules.email)} />
        <AuthField label={t("auth.password")} type="password" autoComplete="new-password" placeholder={t("auth.newPasswordPh")} error={errors.password?.message} {...register("password", rules.newPassword)} />
        <AuthField label={t("auth.confirm")} type="password" autoComplete="new-password" placeholder={t("auth.confirmPh")} error={errors.confirm?.message} {...register("confirm", { ...rules.confirmPassword, validate: (v) => matchesPassword(getValues("password"), t("val.password.mismatch"))(v) })} />
        <PrimaryButton type="submit" loading={loading}>{t("auth.signup")}</PrimaryButton>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-gray-400">
        <span className="h-px flex-1 bg-gray-200" />{t("auth.or")}<span className="h-px flex-1 bg-gray-200" />
      </div>
      <GoogleSignIn text="signup_with" />

      <p className="mt-6 text-sm text-gray-600">
        {t("auth.hasAccount")} <Link href="/" className="font-semibold text-[#0866ff] hover:underline">{t("auth.loginLink")}</Link>
      </p>
    </>
  )
}
