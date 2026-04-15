"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { HotelRequestForm } from "@/components/requests/hotel-request-form"
import { ArrowLeft, Hotel } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NewHotelRequestPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/marketing/hotels">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Hotel className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">New Hotel Request</h1>
            <p className="text-muted-foreground mt-1">Submit a new hotel accommodation request for approval</p>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Hotel Accommodation Details</CardTitle>
          <CardDescription>
            Fill in the hotel information below. Fields marked with * are required.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HotelRequestForm onSuccessRedirect="/dashboard/marketing/hotels" />
        </CardContent>
      </Card>

      <Card className="bg-muted/50">
        <CardHeader>
          <CardTitle className="text-base">Important Notes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>• Hotel requests require approval before booking</p>
          <p>• Provide accurate check-in and check-out dates</p>
          <p>• Specify hotel name if you have a preferred choice</p>
          <p>• Include all guests in the guest names field</p>
          <p>• Estimated costs per night help with budget planning</p>
          <p>• Allow at least 3 business days for processing</p>
        </CardContent>
      </Card>
    </div>
  )
}
