"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Calendar, MapPin, User, Hotel } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"

interface HotelRequest {
  id: number
  requested_by: string
  hotel_name: string
  city: string
  check_in_date: string
  check_out_date: string
  number_of_rooms: number
  room_type: string
  purpose: string
  special_requests: string
  status: string
  created_at: string
  requester?: {
    full_name: string
    email: string
    phone: string
  }
}

export default function HotelRequestViewPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [request, setRequest] = useState<HotelRequest | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchRequest()
  }, [params.id])

  const fetchRequest = async () => {
    try {
      const response = await fetch(`/api/hotel-requests/${params.id}`)
      if (response.ok) {
        const data = await response.json()
        setRequest(data.data || data)
      } else {
        toast({
          title: "Error",
          description: "Failed to load hotel request",
          variant: "destructive",
        })
        router.push("/dashboard/marketing/hotels")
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

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "confirmed":
      case "booked":
        return "bg-green-500/10 text-green-700"
      case "pending":
        return "bg-yellow-500/10 text-yellow-700"
      case "cancelled":
        return "bg-red-500/10 text-red-700"
      default:
        return "bg-gray-500/10 text-gray-700"
    }
  }

  const calculateNights = () => {
    if (!request?.check_in_date || !request?.check_out_date) return 0
    const checkIn = new Date(request.check_in_date)
    const checkOut = new Date(request.check_out_date)
    const diffTime = Math.abs(checkOut.getTime() - checkIn.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading hotel request...</p>
        </div>
      </div>
    )
  }

  if (!request) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <Hotel className="h-12 w-12 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Hotel Request Not Found</h2>
        <p className="text-muted-foreground mb-4">The hotel request you're looking for doesn't exist.</p>
        <Button onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Go Back
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/marketing/hotels">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-foreground">Hotel Request Details</h1>
          <p className="text-muted-foreground mt-1">View hotel booking information</p>
        </div>
        <Badge className={getStatusColor(request.status)}>{request.status}</Badge>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Hotel className="h-5 w-5" />
              Hotel Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Hotel Name</label>
              <p className="text-lg font-semibold mt-1">{request.hotel_name || "N/A"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">City</label>
              <p className="mt-1 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                {request.city || "N/A"}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Check-In</label>
                <p className="mt-1 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  {request.check_in_date ? new Date(request.check_in_date).toLocaleDateString() : "N/A"}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Check-Out</label>
                <p className="mt-1 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  {request.check_out_date ? new Date(request.check_out_date).toLocaleDateString() : "N/A"}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Number of Nights</label>
                <p className="mt-1 font-semibold">{calculateNights()} nights</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Number of Rooms</label>
                <p className="mt-1 font-semibold">{request.number_of_rooms || 0} room(s)</p>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Room Type</label>
              <p className="mt-1 capitalize">{request.room_type || "N/A"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Purpose</label>
              <p className="mt-1">{request.purpose || "N/A"}</p>
            </div>
            {request.special_requests && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Special Requests</label>
                <p className="mt-1">{request.special_requests}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Requester Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Name</label>
              <p className="mt-1">{request.requester?.full_name || "N/A"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Email</label>
              <p className="mt-1">{request.requester?.email || "N/A"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Phone</label>
              <p className="mt-1">{request.requester?.phone || "N/A"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Request Date</label>
              <p className="mt-1">
                {request.created_at ? new Date(request.created_at).toLocaleDateString() : "N/A"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-4">
        <Link href="/dashboard/marketing/hotels">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Hotels
          </Button>
        </Link>
        <Link href={`/dashboard/marketing/hotels/${params.id}/edit`}>
          <Button>Edit Request</Button>
        </Link>
      </div>
    </div>
  )
}
