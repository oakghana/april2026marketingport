import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Toaster } from "@/components/ui/toaster"
import AuthBoundary from "@/components/auth-boundary"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })

export const metadata: Metadata = {
  title: "QCC Marketing & Accounts Tracker",
  description: "Quality Control Company Limited - Marketing and Accounts Management System",
  generator: "v0.app",
  icons: {
    icon: "/images/cocobod-logo.png",
    apple: "/images/cocobod-logo.png",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans antialiased`}>
        <AuthBoundary>{children}</AuthBoundary>
        <Toaster />
      </body>
    </html>
  )
}
