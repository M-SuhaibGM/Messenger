"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { GoogleLogin } from "@react-oauth/google";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/lib/api";

const GOOGLE_ENABLED = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);

export default function LoginPage() {
  const [loading, setloading] = useState(false);
  const [gloading, setgloading] = useState(false)
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const { status, login, loginWithGoogle } = useAuth();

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
      await login(String(form.get("email")), String(form.get("password")));
      toast.success("Logged in")
    } catch (error) {
      toast.error(getErrorMessage(error, "Invalid email or password"))
    } finally {
      setloading(false)
    }
  };

  const handleGoogle = async (credentialResponse) => {
    if (!credentialResponse?.credential) return toast.error("Google sign-in failed");
    setgloading(true)
    try {
      await loginWithGoogle(credentialResponse.credential);
      toast.success("Logged in")
    } catch (error) {
      toast.error(getErrorMessage(error, "Google sign-in failed"))
    } finally {
      setgloading(false)
    }
  }

  return (
    <div className="flex items-center justify-center py-20">
      <Card className=" w-[400px] ">
        <CardHeader>
          <CardTitle>Login</CardTitle>
          <CardDescription>Sign in to your account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <Label>Email</Label>
              <Input type="email" name="email" placeholder="Enter you Email" required />
            </div>
            <div className="relative">
              <Label>Password</Label>
              <div className="relative">
                <Input
                  placeholder="Enter you Password"
                  type={showPassword ? "text" : "password"}
                  required
                  name="password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2 text-gray-500"
                  disabled={loading}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
            <Button disabled={loading} className="bg-blue-500" type="submit">Login{loading && <Loader2 className="animate-spin h-3 w-3" />}</Button>
          </form>

          {GOOGLE_ENABLED && (
            <div className="mt-3 flex flex-col items-center gap-2">
              <span className="text-xs text-gray-400">or</span>
              <div className={gloading ? "pointer-events-none opacity-60" : ""}>
                <GoogleLogin
                  onSuccess={handleGoogle}
                  onError={() => toast.error("Google sign-in failed")}
                  text="signin_with"
                  shape="rectangular"
                  width="352"
                />
              </div>
            </div>
          )}

          <p className="mt-4 text-sm">
            Don’t have an account? <Link href="/register" className="underline">Register</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
