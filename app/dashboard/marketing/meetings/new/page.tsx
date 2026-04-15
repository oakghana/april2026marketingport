"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { MeetingFormProtocol } from "@/components/requests/meeting-form-protocol"
import { useAuth } from "@/lib/auth-context"

export default function NewMarketingMeetingPage() {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) {
      router.push("/")
    }
  }, [loading, user, router])

  if (loading || !user) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-muted-foreground">Preparing meeting form...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/marketing/meetings">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Add A Meeting</h1>
          <p className="text-muted-foreground mt-1">Request protocol services for your meeting</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Meeting Request Details</CardTitle>
          <CardDescription>Fill in the form below to request protocol services</CardDescription>
        </CardHeader>
        <CardContent>
          <MeetingFormProtocol onSuccessRedirect="/dashboard/marketing/meetings" />
        </CardContent>
      </Card>
    </div>
  )
}
