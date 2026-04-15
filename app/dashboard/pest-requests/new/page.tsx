"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { PestControlFormV2 } from "@/components/requests/pest-control-form-v2"
import { NonStaffPestRequestForm } from "@/components/requests/non-staff-pest-form"

export default function NewPestRequestPage() {
  const { user, loading } = useAuth()
  const router = useRouter()

  console.log("[v0] NewPestRequestPage rendering, user:", user?.email, "loading:", loading)

  useEffect(() => {
    if (!loading && !user) {
      console.log("[v0] No user found, redirecting to login")
      router.push("/")
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-2" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const isNonStaff = user.role_name === "non-staff" || user.role_name === "Client" || user.role_name?.toLowerCase() === "client"
  const personaLabel = isNonStaff ? "Client module" : "Marketing & Accounts"
  const heroDescription = isNonStaff
    ? "Log detailed pest issues, attach precise facility information, and get immediate scheduling feedback."
    : "Capture every mandatory field before assignments, so marketing, regional, and approval modules stay in sync."

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card/80 p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/dashboard/pest-requests">
            <Button variant="ghost" size="icon" aria-label="Back to pest requests">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <p className="text-sm text-muted-foreground">Pest service workspace</p>
            <h1 className="text-3xl font-bold text-foreground">New Pest Control Request</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{heroDescription}</p>
          </div>
        </div>
        <Badge variant="secondary" className="text-xs uppercase tracking-wide">
          {personaLabel}
        </Badge>
      </div>

      <Card className="rounded-2xl border bg-card shadow-sm">
        <CardHeader className="border-b">
          <p className="text-xs uppercase text-muted-foreground">Service intake</p>
          <CardTitle className="text-2xl font-semibold">
            {isNonStaff ? "Client pest control request" : "Staff pest control request"}
          </CardTitle>
          <CardDescription>
            {isNonStaff
              ? "Provide detailed contact and facility information so marketing can respond in one pass."
              : "Capture the required client, department, HOD, and location details before assignment."}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 md:p-6">
          {isNonStaff ? <NonStaffPestRequestForm /> : <PestControlFormV2 />}
        </CardContent>
      </Card>
    </div>
  )
}
