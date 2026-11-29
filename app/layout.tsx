import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import ToastaerContext from "@/context/ToastaerContext";
import ActiveStatus from "@/components/ui/ActiveStatus";

export const metadata: Metadata = {
  title: "Messenger",
  description: "Realtime chat",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body >
        <AuthProvider>
          <ToastaerContext />
          <ActiveStatus/>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
