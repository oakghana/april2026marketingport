"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"
import { PestControlFormV2 } from "@/components/requests/pest-control-form-v2"
import { MeetingForm } from "@/components/requests/meeting-form"
import { BusinessCardForm } from "@/components/requests/business-card-form"
import { useAuth } from "@/lib/auth-context"

function NewRequestPageContent() {
  console.log("[v0] NewRequestPage rendering")

  const router = useRouter()
  const searchParams = useSearchParams()
  const [activeTab, setActiveTab] = useState("pest-control")
  const { user, loading } = useAuth()

  useEffect(() => {
    console.log("[v0] NewRequestPage mounted, user:", user?.email, "loading:", loading)
    const type = searchParams.get("type")
    if (type) {
      setActiveTab(type)
    }
  }, [searchParams, user, loading])

  if (loading) {
    console.log("[v0] NewRequestPage: Still loading user...")
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    console.log("[v0] NewRequestPage: No user found, redirecting...")
    router.push("/")
    return null
  }

  const isNonStaff = user?.role_name === "non-staff"
  console.log("[v0] NewRequestPage: Rendering form for user role:", user.role_name, "isNonStaff:", isNonStaff)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={isNonStaff ? "/dashboard/pest-requests" : "/dashboard/my-requests"}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground">New Request</h1>
          <p className="text-muted-foreground mt-1">Create a new service request</p>
        </div>
      </div>

      {/* Request Forms */}
      <Card>
        <CardHeader>
          <CardTitle>Select Request Type</CardTitle>
          <CardDescription>
            {isNonStaff
              ? "As a non-staff user, you can only submit pest control requests"
              : "Choose the type of service you need"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isNonStaff ? (
            <div className="mt-6">
              <PestControlFormV2 />
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="pest-control">Pest Control</TabsTrigger>
                <TabsTrigger value="meeting">Meeting</TabsTrigger>
                <TabsTrigger value="business-cards">Business Cards</TabsTrigger>
              </TabsList>

              <TabsContent value="pest-control" className="mt-6">
                <PestControlFormV2 />
              </TabsContent>

              <TabsContent value="meeting" className="mt-6">
                <MeetingForm onSuccessRedirect="/dashboard/meeting-requests" />
              </TabsContent>

              <TabsContent value="business-cards" className="mt-6">
                <BusinessCardForm />
              </TabsContent>
            </Tabs>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function NewRequestPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
      }
    >
      <NewRequestPageContent />
    </Suspense>
  )
}
