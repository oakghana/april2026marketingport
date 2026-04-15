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

interface HotelRequest {
  id: string
  hotel_name: string
  city: string
  check_in_date: string
  check_out_date: string
  room_type: string
  number_of_rooms: number
  guest_name: string
  purpose: string
  notes: string | null
  status: string
  estimated_cost: number
}

export default function EditHotelRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const { toast } = useToast()
  const [request, setRequest] = useState<HotelRequest | null>(null)
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    fetchRequest()
  }, [resolvedParams.id])

  const fetchRequest = async () => {
    try {
      const response = await fetch(`/api/hotel-requests/${resolvedParams.id}`)
      
      if (response.ok) {
        const data = await response.json()
        setRequest(data.data || data)
      } else {
        toast({
          title: "Error",
          description: "Failed to load hotel request",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error fetching hotel request:", error)
      toast({
        title: "Error",
        description: "Failed to load hotel request",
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
      hotel_name: formData.get("hotel_name") as string,
      city: formData.get("city") as string,
      check_in_date: formData.get("check_in_date") as string,
      check_out_date: formData.get("check_out_date") as string,
      room_type: formData.get("room_type") as string,
      number_of_rooms: parseInt(formData.get("number_of_rooms") as string),
      guest_name: formData.get("guest_name") as string,
      purpose: formData.get("purpose") as string,
      notes: formData.get("notes") as string,
      estimated_cost: parseFloat(formData.get("estimated_cost") as string),
    }

    try {
      const response = await fetch(`/api/hotel-requests/${resolvedParams.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        toast({
          title: "Hotel Request Updated",
          description: "The hotel request has been updated successfully",
        })
        router.push(`/dashboard/marketing/hotels/${resolvedParams.id}`)
      } else {
        throw new Error("Update failed")
      }
    } catch (error) {
      toast({
        title: "Update Failed",
        description: "Could not update hotel request",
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
        <p className="text-muted-foreground">Hotel request not found</p>
        <Link href="/dashboard/marketing/hotels">
          <Button className="mt-4">Back to Hotel Requests</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/dashboard/marketing/hotels/${resolvedParams.id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Edit Hotel Request</h1>
          <p className="text-muted-foreground">Update hotel booking details</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Hotel Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="hotel_name">Hotel Name *</Label>
                <Input
                  id="hotel_name"
                  name="hotel_name"
                  defaultValue={request.hotel_name}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="city">City *</Label>
                <Input
                  id="city"
                  name="city"
                  defaultValue={request.city}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="guest_name">Guest Name *</Label>
                <Input
                  id="guest_name"
                  name="guest_name"
                  defaultValue={request.guest_name}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="room_type">Room Type *</Label>
                <Select name="room_type" defaultValue={request.room_type} required>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="single">Single</SelectItem>
                    <SelectItem value="double">Double</SelectItem>
                    <SelectItem value="suite">Suite</SelectItem>
                    <SelectItem value="deluxe">Deluxe</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="number_of_rooms">Number of Rooms *</Label>
                <Input
                  id="number_of_rooms"
                  name="number_of_rooms"
                  type="number"
                  min="1"
                  defaultValue={request.number_of_rooms}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="check_in_date">Check-in Date *</Label>
                <Input
                  id="check_in_date"
                  name="check_in_date"
                  type="date"
                  defaultValue={request.check_in_date}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="check_out_date">Check-out Date *</Label>
                <Input
                  id="check_out_date"
                  name="check_out_date"
                  type="date"
                  defaultValue={request.check_out_date}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="estimated_cost">Estimated Cost (GHS)</Label>
                <Input
                  id="estimated_cost"
                  name="estimated_cost"
                  type="number"
                  step="0.01"
                  defaultValue={request.estimated_cost}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="purpose">Purpose *</Label>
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
                  "Update Hotel Request"
                )}
              </Button>
              <Link href={`/dashboard/marketing/hotels/${resolvedParams.id}`}>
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
