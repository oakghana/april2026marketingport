"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FlightRequestForm } from "@/components/requests/flight-request-form"
import { ArrowLeft, Plane } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NewFlightRequestPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/marketing/flights">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Plane className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">New Flight Request</h1>
            <p className="text-muted-foreground mt-1">Submit a new flight booking request for approval</p>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Flight Details</CardTitle>
          <CardDescription>
            Fill in the flight information below. Fields marked with * are required.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FlightRequestForm onSuccessRedirect="/dashboard/marketing/flights" />
        </CardContent>
      </Card>

      <Card className="bg-muted/50">
        <CardHeader>
          <CardTitle className="text-base">Important Notes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>• Flight requests require approval before booking</p>
          <p>• Provide accurate travel dates and destinations</p>
          <p>• Include all travelers in the passenger names field</p>
          <p>• Estimated costs help with budget planning</p>
          <p>• Allow at least 5 business days for processing</p>
        </CardContent>
      </Card>
    </div>
  )
}
