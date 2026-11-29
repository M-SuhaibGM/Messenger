import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Forgot your password",
  description: "Request a password reset link for your Messenger account.",
  alternates: { canonical: "/forgot-password" },
  openGraph: { title: "Forgot your password", description: "Request a password reset link for your Messenger account.", url: "/forgot-password" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
