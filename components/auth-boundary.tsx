"use client"

import type React from "react"
import { usePathname } from "next/navigation"
import { AuthProvider } from "@/lib/auth-context"

export default function AuthBoundary({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  if (pathname?.startsWith("/pay/")) {
    return <>{children}</>
  }

  return <AuthProvider>{children}</AuthProvider>
}
