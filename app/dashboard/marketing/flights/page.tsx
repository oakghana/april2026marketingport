"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Plane, Search, Plus, Eye, Edit, Trash2, Loader2 } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

interface FlightRequest {
  id: number
  requested_by: string
  departure_city: string
  arrival_city: string
  departure_date: string
  return_date: string
  status: string
  created_at: string
  requester?: {
    full_name: string
    email: string
  }
}

export default function FlightsPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [flights, setFlights] = useState<FlightRequest[]>([])
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    fetchFlights()
  }, [])

  const fetchFlights = async () => {
    try {
      console.log("[v0] Fetching flight requests...")
      const response = await fetch("/api/flight-requests")
      if (!response.ok) {
        throw new Error("Failed to fetch flights")
      }
      const data = await response.json()
      console.log("[v0] Fetched flights:", data.data?.length || 0)
      setFlights(Array.isArray(data) ? data : data.data || [])
    } catch (error) {
      console.error("[v0] Error fetching flights:", error)
      toast({
        title: "Error",
        description: "Failed to load flight requests",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const filteredFlights = flights.filter(
    (flight) =>
      flight.requester?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      flight.departure_city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      flight.arrival_city?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const handleDelete = async (id: number) => {
    try {
      const response = await fetch(`/api/flight-requests/${id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Failed to delete flight")
      }

      toast({
        title: "Flight Request Deleted",
        description: "The flight request has been removed.",
      })
      fetchFlights()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete flight request",
        variant: "destructive",
      })
    }
  }

  const pendingCount = flights.filter((f) => f.status === "pending").length
  const bookedCount = flights.filter((f) => f.status === "booked" || f.status === "confirmed").length

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Flight Requests</h1>
          <p className="text-muted-foreground">Manage flight bookings and travel requests</p>
        </div>
        <Link href="/dashboard/marketing/flights/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Flight Request
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
            <Plane className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingCount}</div>
            <p className="text-xs text-muted-foreground">Awaiting approval</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Booked Flights</CardTitle>
            <Plane className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{bookedCount}</div>
            <p className="text-xs text-muted-foreground">Confirmed bookings</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
            <Plane className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{flights.length}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>All Flight Requests</CardTitle>
              <CardDescription>View and manage flight bookings</CardDescription>
            </div>
            <div className="relative w-64">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search flights..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredFlights.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {flights.length === 0 ? "No flight requests yet" : "No flights match your search"}
              </div>
            ) : (
              filteredFlights.map((flight) => (
                <Card key={flight.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold text-lg">
                            {flight.departure_city} → {flight.arrival_city}
                          </h3>
                          <Badge
                            variant={
                              flight.status === "booked" || flight.status === "confirmed" ? "default" : "secondary"
                            }
                          >
                            {flight.status}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
                          <div>
                            <span className="font-medium">Passenger:</span>{" "}
                            {flight.requester?.full_name || flight.requester?.email || "Unknown"}
                          </div>
                          <div>
                            <span className="font-medium">Departure:</span>{" "}
                            {flight.departure_date ? new Date(flight.departure_date).toLocaleDateString() : "N/A"}
                          </div>
                          <div>
                            <span className="font-medium">Return:</span>{" "}
                            {flight.return_date ? new Date(flight.return_date).toLocaleDateString() : "N/A"}
                          </div>
                          <div>
                            <span className="font-medium">Requested:</span>{" "}
                            {flight.created_at ? new Date(flight.created_at).toLocaleDateString() : "N/A"}
                          </div>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm">
                            Actions
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/dashboard/marketing/flights/${flight.id}`}>
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/dashboard/marketing/flights/${flight.id}/edit`}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(flight.id)} className="text-destructive">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
