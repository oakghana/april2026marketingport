"use client"

import { use, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"

interface FlightRequest {
  id: string
  passenger_name: string
  departure_city: string
  arrival_city: string
  departure_date: string
  return_date: string | null
  travel_class: string
  number_of_passengers: number
  purpose: string
  notes: string | null
  status: string
}

export default function EditFlightRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const { toast } = useToast()
  const [request, setRequest] = useState<FlightRequest | null>(null)
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    fetchRequest()
  }, [resolvedParams.id])

  const fetchRequest = async () => {
    try {
      const response = await fetch(`/api/flight-requests/${resolvedParams.id}`)
      
      if (response.ok) {
        const data = await response.json()
        setRequest(data.data || data)
      } else {
        toast({
          title: "Error",
          description: "Failed to load flight request",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error fetching flight request:", error)
      toast({
        title: "Error",
        description: "Failed to load flight request",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSubmitting(true)

    const formData = new FormData(e.currentTarget)
    const payload = {
      passenger_name: formData.get("passenger_name") as string,
      departure_city: formData.get("departure_city") as string,
      arrival_city: formData.get("arrival_city") as string,
      departure_date: formData.get("departure_date") as string,
      return_date: formData.get("return_date") as string || null,
      travel_class: formData.get("travel_class") as string,
      number_of_passengers: parseInt(formData.get("number_of_passengers") as string),
      purpose: formData.get("purpose") as string,
      notes: formData.get("notes") as string,
    }

    try {
      const response = await fetch(`/api/flight-requests/${resolvedParams.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        toast({
          title: "Flight Request Updated",
          description: "The flight request has been updated successfully",
        })
        router.push(`/dashboard/marketing/flights/${resolvedParams.id}`)
      } else {
        throw new Error("Update failed")
      }
    } catch (error) {
      toast({
        title: "Update Failed",
        description: "Could not update flight request",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!request) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Flight request not found</p>
        <Link href="/dashboard/marketing/flights">
          <Button className="mt-4">Back to Flight Requests</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/dashboard/marketing/flights/${resolvedParams.id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Edit Flight Request</h1>
          <p className="text-muted-foreground">Update flight booking details</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Flight Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="passenger_name">Passenger Name *</Label>
                <Input
                  id="passenger_name"
                  name="passenger_name"
                  defaultValue={request.passenger_name}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="number_of_passengers">Number of Passengers *</Label>
                <Input
                  id="number_of_passengers"
                  name="number_of_passengers"
                  type="number"
                  min="1"
                  defaultValue={request.number_of_passengers}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="departure_city">Departure City *</Label>
                <Input
                  id="departure_city"
                  name="departure_city"
                  defaultValue={request.departure_city}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="arrival_city">Arrival City *</Label>
                <Input
                  id="arrival_city"
                  name="arrival_city"
                  defaultValue={request.arrival_city}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="departure_date">Departure Date *</Label>
                <Input
                  id="departure_date"
                  name="departure_date"
                  type="date"
                  defaultValue={request.departure_date}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="return_date">Return Date (Optional)</Label>
                <Input
                  id="return_date"
                  name="return_date"
                  type="date"
                  defaultValue={request.return_date || ""}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="travel_class">Travel Class *</Label>
                <Select name="travel_class" defaultValue={request.travel_class} required>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="economy">Economy</SelectItem>
                    <SelectItem value="premium-economy">Premium Economy</SelectItem>
                    <SelectItem value="business">Business</SelectItem>
                    <SelectItem value="first">First Class</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="purpose">Purpose of Travel *</Label>
              <Textarea
                id="purpose"
                name="purpose"
                rows={3}
                defaultValue={request.purpose}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Additional Notes</Label>
              <Textarea
                id="notes"
                name="notes"
                rows={3}
                defaultValue={request.notes || ""}
              />
            </div>

            <div className="flex gap-4">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Flight Request"
                )}
              </Button>
              <Link href={`/dashboard/marketing/flights/${resolvedParams.id}`}>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
