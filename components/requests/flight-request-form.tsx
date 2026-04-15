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

interface FlightRequestFormProps {
  onSuccessRedirect?: string
}

export function FlightRequestForm({ onSuccessRedirect }: FlightRequestFormProps) {
  const router = useRouter()
  const { toast } = useToast()
  const { user } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form states
  const [departureCity, setDepartureCity] = useState("")
  const [arrivalCity, setArrivalCity] = useState("")
  const [departureDate, setDepartureDate] = useState("")
  const [returnDate, setReturnDate] = useState("")
  const [flightClass, setFlightClass] = useState("economy")
  const [purpose, setPurpose] = useState("")
  const [estimatedCost, setEstimatedCost] = useState("")
  const [numberOfPassengers, setNumberOfPassengers] = useState("1")
  const [passengerNames, setPassengerNames] = useState("")
  const [specialRequirements, setSpecialRequirements] = useState("")

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    
    if (!user?.id) {
      toast({
        title: "Authentication Required",
        description: "You must be logged in to submit a flight request.",
        variant: "destructive",
      })
      return
    }

    if (!departureCity.trim() || !arrivalCity.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide both departure and arrival cities.",
        variant: "destructive",
      })
      return
    }

    if (!departureDate) {
      toast({
        title: "Missing Information",
        description: "Please select a departure date.",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    const payload = {
      request_number: `FLT-${new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14)}-${Math.floor(Math.random() * 1000).toString().padStart(3, "0")}`,
      departure_city: departureCity.trim(),
      arrival_city: arrivalCity.trim(),
      departure_date: departureDate,
      return_date: returnDate || null,
      purpose: purpose.trim() || null,
      estimated_cost: estimatedCost ? parseFloat(estimatedCost) : null,
      flight_class: flightClass,
      number_of_passengers: parseInt(numberOfPassengers) || 1,
      passenger_names: passengerNames.trim() || null,
      special_requirements: specialRequirements.trim() || null,
      requested_by: user.id,
      status: "pending",
    }

    try {
      const response = await fetch("/api/flight-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}))
        throw new Error(errorBody?.error || "Unable to submit flight request")
      }

      toast({
        title: "Request Submitted",
        description: "Your flight request has been submitted for approval.",
      })

      router.push(onSuccessRedirect || "/dashboard/marketing/flights")
      router.refresh()
    } catch (error: any) {
      console.error("[FlightRequest] Submission failed:", error)
      toast({
        title: "Submission Failed",
        description: error?.message || "We couldn't submit your flight request. Please try again.",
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
          <Label htmlFor="departure-city">Departure City *</Label>
          <Input
            id="departure-city"
            placeholder="e.g., Accra"
            value={departureCity}
            onChange={(e) => setDepartureCity(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="arrival-city">Arrival City *</Label>
          <Input
            id="arrival-city"
            placeholder="e.g., Kumasi"
            value={arrivalCity}
            onChange={(e) => setArrivalCity(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="departure-date">Departure Date *</Label>
          <Input
            id="departure-date"
            type="date"
            value={departureDate}
            onChange={(e) => setDepartureDate(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="return-date">Return Date</Label>
          <Input
            id="return-date"
            type="date"
            value={returnDate}
            onChange={(e) => setReturnDate(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Leave empty for one-way flights</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="flight-class">Flight Class *</Label>
          <Select value={flightClass} onValueChange={setFlightClass} required>
            <SelectTrigger id="flight-class">
              <SelectValue placeholder="Select flight class" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="economy">Economy</SelectItem>
              <SelectItem value="premium-economy">Premium Economy</SelectItem>
              <SelectItem value="business">Business</SelectItem>
              <SelectItem value="first">First Class</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="passengers">Number of Passengers *</Label>
          <Input
            id="passengers"
            type="number"
            min="1"
            placeholder="1"
            value={numberOfPassengers}
            onChange={(e) => setNumberOfPassengers(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="estimated-cost">Estimated Cost (GHS)</Label>
          <Input
            id="estimated-cost"
            type="number"
            step="0.01"
            placeholder="e.g., 2500"
            value={estimatedCost}
            onChange={(e) => setEstimatedCost(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="passenger-names">Passenger Names</Label>
        <Textarea
          id="passenger-names"
          placeholder="Enter passenger names separated by new lines or commas"
          rows={3}
          value={passengerNames}
          onChange={(e) => setPassengerNames(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">Include yourself and any other travelers</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="purpose">Purpose of Travel *</Label>
        <Textarea
          id="purpose"
          placeholder="Describe the purpose of your travel..."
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
          placeholder="Any special arrangements needed (meal preferences, seating, accessibility, etc.)..."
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
