import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Reset your password",
  description: "Choose a new password for your Messenger account.",
  alternates: { canonical: "/reset-password" },
  openGraph: { title: "Reset your password", description: "Choose a new password for your Messenger account.", url: "/reset-password" },
  robots: { index: false, follow: false },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
