import { ImageResponse } from "next/og"
import { SITE_NAME } from "@/lib/seo"

export const alt = `${SITE_NAME} – Real-time chat`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", background: "#ffffff", color: "#111827",
        }}
      >
        <svg width="180" height="180" viewBox="0 0 36 36">
          <path fill="#0084ff" d="M18 2C9 2 2 8.6 2 17c0 4.5 2 8.4 5.2 11v6l5.4-3c1.7.5 3.5.7 5.4.7 9 0 16-6.6 16-15S27 2 18 2z" />
          <path fill="#fff" d="m8.5 21.5 5-8 5 4 5-4-5 8-5-4-5 4z" />
        </svg>
        <div style={{ fontSize: 84, fontWeight: 700, marginTop: 24 }}>{SITE_NAME}</div>
        <div style={{ fontSize: 36, color: "#4b5563", marginTop: 12 }}>Real-time chat for friends and groups</div>
      </div>
    ),
    size
  )
}
