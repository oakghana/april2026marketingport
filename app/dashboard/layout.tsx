"use client"

import type React from "react"
import { DashboardLayout } from "@/components/dashboard-layout"

// Force dynamic rendering for all dashboard pages
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export default function Layout({ children }: { children: React.ReactNode }) {
  return <DashboardLayout>{children}</DashboardLayout>
}
