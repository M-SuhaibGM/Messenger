import type { Metadata } from "next"

export const metadata: Metadata = {
  title: { absolute: "Messenger – Log in or sign up for real-time chat" },
  description: "Log in to Messenger to chat in real time, share photos and create group conversations.",
}

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return children
}
