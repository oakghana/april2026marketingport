"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"

interface HotelRequestFormProps {
  onSuccessRedirect?: string
}

export function HotelRequestForm({ onSuccessRedirect }: HotelRequestFormProps) {
  const router = useRouter()
  const { toast } = useToast()
  const { user } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form states
  const [hotelName, setHotelName] = useState("")
  const [location, setLocation] = useState("")
  const [checkInDate, setCheckInDate] = useState("")
  const [checkOutDate, setCheckOutDate] = useState("")
  const [roomType, setRoomType] = useState("standard")
  const [numberOfRooms, setNumberOfRooms] = useState("1")
  const [numberOfGuests, setNumberOfGuests] = useState("1")
  const [purpose, setPurpose] = useState("")
  const [estimatedCost, setEstimatedCost] = useState("")
  const [guestNames, setGuestNames] = useState("")
  const [specialRequirements, setSpecialRequirements] = useState("")

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    
    if (!user?.id) {
      toast({
        title: "Authentication Required",
        description: "You must be logged in to submit a hotel request.",
        variant: "destructive",
      })
      return
    }

    if (!location.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide the hotel location/city.",
        variant: "destructive",
      })
      return
    }

    if (!checkInDate || !checkOutDate) {
      toast({
        title: "Missing Information",
        description: "Please select both check-in and check-out dates.",
        variant: "destructive",
      })
      return
    }

    // Validate dates
    const checkIn = new Date(checkInDate)
    const checkOut = new Date(checkOutDate)
    if (checkOut <= checkIn) {
      toast({
        title: "Invalid Dates",
        description: "Check-out date must be after check-in date.",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    const payload = {
      request_number: `HTL-${new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14)}-${Math.floor(Math.random() * 1000).toString().padStart(3, "0")}`,
      hotel_name: hotelName.trim() || null,
      location: location.trim(),
      check_in_date: checkInDate,
      check_out_date: checkOutDate,
      room_type: roomType,
      number_of_rooms: parseInt(numberOfRooms) || 1,
      number_of_guests: parseInt(numberOfGuests) || 1,
      purpose: purpose.trim() || null,
      estimated_cost: estimatedCost ? parseFloat(estimatedCost) : null,
      guest_names: guestNames.trim() || null,
      special_requirements: specialRequirements.trim() || null,
      requested_by: user.id,
      status: "pending",
    }

    try {
      const response = await fetch("/api/hotel-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}))
        throw new Error(errorBody?.error || "Unable to submit hotel request")
      }

      toast({
        title: "Request Submitted",
        description: "Your hotel request has been submitted for approval.",
      })

      router.push(onSuccessRedirect || "/dashboard/marketing/hotels")
      router.refresh()
    } catch (error: any) {
      console.error("[HotelRequest] Submission failed:", error)
      toast({
        title: "Submission Failed",
        description: error?.message || "We couldn't submit your hotel request. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="hotel-name">Hotel Name (Optional)</Label>
          <Input
            id="hotel-name"
            placeholder="e.g., Golden Tulip Hotel"
            value={hotelName}
            onChange={(e) => setHotelName(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Leave empty if hotel selection is flexible</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="location">Location/City *</Label>
          <Input
            id="location"
            placeholder="e.g., Kumasi"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="check-in-date">Check-In Date *</Label>
          <Input
            id="check-in-date"
            type="date"
            value={checkInDate}
            onChange={(e) => setCheckInDate(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="check-out-date">Check-Out Date *</Label>
          <Input
            id="check-out-date"
            type="date"
            value={checkOutDate}
            onChange={(e) => setCheckOutDate(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="room-type">Room Type *</Label>
          <Select value={roomType} onValueChange={setRoomType} required>
            <SelectTrigger id="room-type">
              <SelectValue placeholder="Select room type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="standard">Standard Room</SelectItem>
              <SelectItem value="deluxe">Deluxe Room</SelectItem>
              <SelectItem value="suite">Suite</SelectItem>
              <SelectItem value="executive">Executive Room</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="number-of-rooms">Number of Rooms *</Label>
          <Input
            id="number-of-rooms"
            type="number"
            min="1"
            placeholder="1"
            value={numberOfRooms}
            onChange={(e) => setNumberOfRooms(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="number-of-guests">Number of Guests *</Label>
          <Input
            id="number-of-guests"
            type="number"
            min="1"
            placeholder="1"
            value={numberOfGuests}
            onChange={(e) => setNumberOfGuests(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="estimated-cost">Estimated Cost per Night (GHS)</Label>
          <Input
            id="estimated-cost"
            type="number"
            step="0.01"
            placeholder="e.g., 350"
            value={estimatedCost}
            onChange={(e) => setEstimatedCost(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="guest-names">Guest Names</Label>
        <Textarea
          id="guest-names"
          placeholder="Enter guest names separated by new lines or commas"
          rows={3}
          value={guestNames}
          onChange={(e) => setGuestNames(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">Include yourself and any other guests</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="purpose">Purpose of Stay *</Label>
        <Textarea
          id="purpose"
          placeholder="Describe the purpose of your hotel stay..."
          rows={4}
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="special-requirements">Special Requirements</Label>
        <Textarea
          id="special-requirements"
          placeholder="Any special arrangements needed (breakfast, parking, meeting room, accessibility, etc.)..."
          rows={3}
          value={specialRequirements}
          onChange={(e) => setSpecialRequirements(e.target.value)}
        />
      </div>

      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Submitting..." : "Submit Request"}
        </Button>
      </div>
    </form>
  )
}
