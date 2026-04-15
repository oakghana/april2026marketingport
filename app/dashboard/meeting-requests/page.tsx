"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Plus, Calendar, MapPin, Clock } from "lucide-react"
import { format } from "date-fns"
import { useToast } from "@/hooks/use-toast"

interface MeetingRequest {
  id: number
  title: string
  description: string
  meeting_date: string
  location: string
  status: string
  created_at: string
  requested_by: string
  requester?: {
    full_name: string
    email: string
  }
}

export default function MeetingRequestsPage() {
  const { user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const [requests, setRequests] = useState<MeetingRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<"assigned" | "all">("all")

  // Check if user is regular marketing staff (not head)
  const isRegularMarketingStaff = user?.role_name === "marketing-staff" || 
                                   user?.role_name === "marketing-staff-ho" ||
                                   user?.role_name === "regional-marketing"

  useEffect(() => {
    fetchRequests()
  }, [viewMode])

  const fetchRequests = async () => {
    try {
      console.log("[Meeting Requests Page] Fetching meeting requests...", { viewMode, userId: user?.id })
      // Build URL with assignedOnly parameter
      const assignedOnly = isRegularMarketingStaff && viewMode === "assigned"
      const url = `/api/meeting-requests?userId=${user?.id || ''}&assignedOnly=${assignedOnly}`
      const response = await fetch(url)
      console.log("[Meeting Requests Page] Response status:", response.status)
      
      if (response.ok) {
        const result = await response.json()
        console.log("[Meeting Requests Page] Response data:", result)
        
        // Handle both array and object responses
        const requests = result.success && result.data 
          ? result.data 
          : Array.isArray(result) 
            ? result 
            : []
        console.log("[Meeting Requests Page] Processed requests:", requests.length, "items")
        setRequests(requests)
      } else {
        const errorText = await response.text()
        console.error("[Meeting Requests Page] Error response:", errorText)
        toast({
          title: "Error",
          description: "Failed to load meeting requests",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error("Error fetching meeting requests:", error)
      toast({
        title: "Error",
        description: "Failed to load meeting requests",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pending: "secondary",
      approved: "default",
      rejected: "destructive",
      completed: "outline",
    }
    return <Badge variant={variants[status] || "secondary"}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading meeting requests...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Meeting Requests</h1>
          <p className="text-muted-foreground">Manage and track meeting requests</p>
        </div>
        <div className="flex items-center gap-3">
          {/* View Toggle for Marketing Staff */}
          {isRegularMarketingStaff && (
            <div className="flex items-center gap-2 bg-muted rounded-md p-1">
              <Button
                variant={viewMode === "assigned" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("assigned")}
              >
                My Assigned
              </Button>
              <Button
                variant={viewMode === "all" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("all")}
              >
                All Requests
              </Button>
            </div>
          )}
          <Button onClick={() => router.push("/dashboard/marketing/meetings/new")}>
            <Plus className="mr-2 h-4 w-4" />
            New Meeting Request
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {isRegularMarketingStaff && viewMode === "assigned" ? "My Assigned Meeting Requests" : "All Meeting Requests"}
          </CardTitle>
          <CardDescription>
            {requests.length} {requests.length === 1 ? "request" : "requests"} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <h3 className="mt-4 text-lg font-semibold">No meeting requests</h3>
              <p className="text-muted-foreground">Get started by creating a new meeting request.</p>
              <Button className="mt-4" onClick={() => router.push("/dashboard/marketing/meetings/new")}>
                <Plus className="mr-2 h-4 w-4" />
                Create Meeting Request
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Meeting Date</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Requested By</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell className="font-medium">{request.title}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        {format(new Date(request.meeting_date), "PPp")}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        {request.location}
                      </div>
                    </TableCell>
                    <TableCell>{request.requester?.full_name || "Unknown"}</TableCell>
                    <TableCell>{getStatusBadge(request.status)}</TableCell>
                    <TableCell>{format(new Date(request.created_at), "PP")}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push(`/dashboard/marketing/meetings/${request.id}`)}
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
