"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BusinessCardForm } from "@/components/requests/business-card-form"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NewCardRequestPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/card-requests">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground">New Business Card Request</h1>
          <p className="text-muted-foreground mt-1">Submit a new business card request for approval</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Business Card Details</CardTitle>
          <CardDescription>
            Fill in the business card information below. Fields marked with * are required.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BusinessCardForm />
        </CardContent>
      </Card>
    </div>
  )
}
