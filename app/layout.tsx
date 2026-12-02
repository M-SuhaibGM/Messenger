import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import ToastaerContext from "@/context/ToastaerContext";
import ActiveStatus from "@/components/ui/ActiveStatus";
import PrefsSync from "@/components/ui/PrefsSync";
import { PRE_PAINT_SCRIPT } from "@/lib/prefs";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} – Real-time chat for friends and groups`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["messenger", "chat app", "real-time chat", "group chat", "instant messaging", "online messaging"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} – Real-time chat for friends and groups`,
    description: SITE_DESCRIPTION,
    url: "/",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} – Real-time chat for friends and groups`,
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0084ff",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  applicationCategory: "CommunicationApplication",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");
const CLOUDINARY = "https://res.cloudinary.com";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning: the pre-paint script below sets class/lang/dir from the saved preferences.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* API calls and the socket are anonymous CORS requests (crossOrigin); images are plain <img> (no crossOrigin). */}
        <link rel="preconnect" href={API_URL} crossOrigin="anonymous" />
        <link rel="dns-prefetch" href={API_URL} />
        <link rel="preconnect" href={CLOUDINARY} />
        <link rel="dns-prefetch" href={CLOUDINARY} />
        <script dangerouslySetInnerHTML={{ __html: PRE_PAINT_SCRIPT }} />
      </head>
      <body >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <AuthProvider>
          <ToastaerContext />
          <ActiveStatus/>
          <PrefsSync />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
