"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import toast from "react-hot-toast"
import { useAuth } from "@/context/AuthContext"
import { getErrorMessage } from "@/lib/api"
import { matchesPassword, rules } from "@/lib/validation"
import AuthLayout from "@/components/ui/AuthLayout"
import AuthField from "@/components/ui/AuthField"
import PrimaryButton from "@/components/ui/PrimaryButton"
import GoogleSignIn from "@/components/ui/GoogleSignIn"

interface RegisterForm { name: string; email: string; password: string; confirm: string }

export default function RegisterPage() {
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
      toast.success("Account created")
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not create the account"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title={<>Create your <span className="text-[#0866ff]">account</span></>}
      subtitle="Join Messenger and start chatting in seconds."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <AuthField label="Name" autoComplete="name" placeholder="Full name" error={errors.name?.message} {...register("name", rules.name)} />
        <AuthField label="Email" type="email" autoComplete="email" placeholder="Email address" error={errors.email?.message} {...register("email", rules.email)} />
        <AuthField label="Password" type="password" autoComplete="new-password" placeholder="At least 8 characters, with a letter and a number" error={errors.password?.message} {...register("password", rules.newPassword)} />
        <AuthField label="Confirm password" type="password" autoComplete="new-password" placeholder="Re-enter password" error={errors.confirm?.message} {...register("confirm", { required: "Please confirm your password", validate: (v) => matchesPassword(getValues("password"))(v) })} />
        <PrimaryButton type="submit" loading={loading}>Sign Up</PrimaryButton>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-gray-400">
        <span className="h-px flex-1 bg-gray-200" />or<span className="h-px flex-1 bg-gray-200" />
      </div>
      <GoogleSignIn text="signup_with" />

      <p className="mt-6 text-sm text-gray-600">
        Already have an account? <Link href="/" className="font-semibold text-[#0866ff] hover:underline">Log in</Link>
      </p>
    </AuthLayout>
  )
}
