"use client"

import { use, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Pencil, Trash2, Loader2 } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"

interface FlightRequest {
  id: number
  requested_by: string
  departure_city: string
  arrival_city: string
  departure_date: string
  return_date: string | null
  travel_class: string
  number_of_passengers: number
  purpose: string
  notes: string | null
  status: string
  created_at: string
  requester?: {
    full_name: string
    email: string
    phone?: string
    rank?: string
    departments?: {
      name: string
    }
    locations?: {
      name: string
    }
  }
}

export default function FlightRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const { toast } = useToast()
  const [request, setRequest] = useState<FlightRequest | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)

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

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this flight request?")) {
      return
    }

    try {
      setDeleting(true)
      const response = await fetch(`/api/flight-requests/${resolvedParams.id}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Flight request deleted successfully",
        })
        router.push("/dashboard/marketing/flights")
      } else {
        throw new Error("Failed to delete")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete flight request",
        variant: "destructive",
      })
    } finally {
      setDeleting(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pending: "secondary",
      approved: "default",
      booked: "default",
      confirmed: "outline",
      cancelled: "destructive",
    }
    return <Badge variant={variants[status] || "secondary"}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>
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
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-muted-foreground">Flight request not found</p>
          <Button className="mt-4" onClick={() => router.push("/dashboard/marketing/flights")}>
            Back to Flight Requests
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/marketing/flights">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Flight Request Details</h1>
            <p className="text-muted-foreground">
              {request.departure_city} → {request.arrival_city}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push(`/dashboard/marketing/flights/${resolvedParams.id}/edit`)}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
            {deleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Request Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Status</p>
              <div className="mt-1">{getStatusBadge(request.status)}</div>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Requested By</p>
              <p className="font-medium">{request.requester?.full_name || "Unknown"}</p>
              <p className="text-sm text-muted-foreground">{request.requester?.email}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Date Requested</p>
              <p className="font-medium">{format(new Date(request.created_at), "PPP")}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Number of Passengers</p>
              <p className="font-medium">{request.number_of_passengers}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Flight Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Departure City</p>
              <p className="font-medium">{request.departure_city}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Arrival City</p>
              <p className="font-medium">{request.arrival_city}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Departure Date</p>
              <p className="font-medium">{format(new Date(request.departure_date), "PPP")}</p>
            </div>
            {request.return_date && (
              <div>
                <p className="text-sm text-muted-foreground">Return Date</p>
                <p className="font-medium">{format(new Date(request.return_date), "PPP")}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-muted-foreground">Travel Class</p>
              <p className="font-medium capitalize">{request.travel_class}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Purpose & Notes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Purpose of Travel</p>
              <p className="font-medium mt-1">{request.purpose || "Not specified"}</p>
            </div>
            {request.notes && (
              <div>
                <p className="text-sm text-muted-foreground">Additional Notes</p>
                <p className="font-medium mt-1">{request.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
