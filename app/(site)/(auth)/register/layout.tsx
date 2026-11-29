import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Create your account",
  description: "Sign up for Messenger for free and start chatting in real time with friends and groups.",
  alternates: { canonical: "/register" },
  openGraph: { title: "Create your account", description: "Sign up for Messenger for free and start chatting in real time with friends and groups.", url: "/register" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
