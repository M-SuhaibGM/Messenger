"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import toast from "react-hot-toast"
import { useAuth } from "@/context/AuthContext"
import { getErrorMessage } from "@/lib/api"
import { rules } from "@/lib/validation"
import AuthLayout from "@/components/ui/AuthLayout"
import AuthField from "@/components/ui/AuthField"
import PrimaryButton from "@/components/ui/PrimaryButton"
import GoogleSignIn from "@/components/ui/GoogleSignIn"

interface LoginForm { email: string; password: string }

export default function LoginPage() {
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
      toast.success("Logged in")
    } catch (error) {
      toast.error(getErrorMessage(error, "Invalid email or password"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title={<>A place for <span className="text-[#0866ff]">meaningful conversations</span></>}
      subtitle="Sign in to chat with your friends and family in real time."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <AuthField label="Email" type="email" autoComplete="email" placeholder="Email address" error={errors.email?.message} {...register("email", rules.email)} />
        <AuthField label="Password" type="password" autoComplete="current-password" placeholder="Password" error={errors.password?.message} {...register("password", rules.loginPassword)} />
        <div className="flex items-center gap-4">
          <PrimaryButton type="submit" loading={loading} className="!w-auto px-10">Log In</PrimaryButton>
          <Link href="/forgot-password" className="text-sm font-medium text-[#0866ff] hover:underline">Forgotten password?</Link>
        </div>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-gray-400">
        <span className="h-px flex-1 bg-gray-200" />or<span className="h-px flex-1 bg-gray-200" />
      </div>
      <GoogleSignIn text="signin_with" />

      <p className="mt-6 text-sm text-gray-600">
        Don&apos;t have an account? <Link href="/register" className="font-semibold text-[#0866ff] hover:underline">Create one</Link>
      </p>
    </AuthLayout>
  )
}
