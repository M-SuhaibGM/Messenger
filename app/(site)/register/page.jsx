"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/lib/api";
import GoogleSignIn from "@/components/ui/GoogleSignIn";

export default function RegisterPage() {
  const [loading, setloading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const { status, register } = useAuth();

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace("/users")
    }
  }, [status, router])

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setloading(true)
    try {
      await register(String(form.get("name")), String(form.get("email")), String(form.get("password")));
      toast.success("Account created")
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not create the account"));
    } finally {
      setloading(false)
    }
  };

  return (
    <div className="flex items-center justify-center py-10">
      <Card className="w-[400px]">
        <CardHeader>
          <CardTitle>Register</CardTitle>
          <CardDescription>Create your account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Label>Name</Label>
            <Input name="name" placeholder='Enter your Name' required />
            <Label>Email</Label>
            <Input type="email" name="email" placeholder="Enter your Email" required />

            <div className="relative">
              <Label>Password</Label>
              <div className="relative">
                <Input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  placeholder="Enter password (min 8 characters)"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2 text-gray-500"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
            <Button disabled={loading} className="bg-blue-500" type="submit">Register{loading && <Loader2 className="animate-spin h-3 w-3" />}</Button>
          </form>

          <div className="mt-3">
            <GoogleSignIn text="signup_with" />
          </div>

          <p className="mt-4 text-sm">
            Already have an account? <Link href="/" className="underline">Login</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
