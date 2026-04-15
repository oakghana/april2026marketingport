"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  FileText,
  Calendar,
  Hotel,
  Plane,
  CreditCard,
  Bug,
  CheckCircle2,
  Clock,
  XCircle,
  Eye,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface Request {
  id: string
  type: "pest" | "meeting" | "hotel" | "flight" | "card"
  reference_number: string
  title: string
  submitted_by: string
  staff_number: string
  department: string
  location: string
  status: "pending" | "approved" | "rejected"
  submitted_date: string
  priority: "low" | "medium" | "high"
  description: string
  details: any
}

export default function HODRequestsPage() {
  const [requests, setRequests] = useState<Request[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null)
  const [activeTab, setActiveTab] = useState("all")

  useEffect(() => {
    fetchRequests()
  }, [])

  const fetchRequests = async () => {
    try {
      // Fetch real data from APIs
      const [pestRes, meetingRes, cardRes, flightRes, hotelRes] = await Promise.all([
        fetch("/api/pest-requests"),
        fetch("/api/meeting-requests"),
        fetch("/api/card-requests"),
        fetch("/api/flight-requests"),
        fetch("/api/hotel-requests"),
      ])

      const pestData = pestRes.ok ? await pestRes.json() : { requests: [] }
      const meetingData = meetingRes.ok ? await meetingRes.json() : { requests: [] }
      const cardData = cardRes.ok ? await cardRes.json() : { requests: [] }
      const flightData = flightRes.ok ? await flightRes.json() : { requests: [] }
      const hotelData = hotelRes.ok ? await hotelRes.json() : { requests: [] }

      // Transform and combine all requests
      const allRequests: Request[] = [
        ...(Array.isArray(pestData.requests) ? pestData.requests.map((r: any) => ({
          id: r.id,
          type: "pest" as const,
          reference_number: r.request_number || `PEST-${r.id}`,
          title: `Pest Control - ${r.service_type || "Service"}`,
          submitted_by: r.requested_by_user?.full_name || "Unknown",
          staff_number: r.requested_by_user?.staff_number || "N/A",
          department: r.requested_by_user?.department_name || "N/A",
          location: r.location?.name || "N/A",
          status: r.status || "pending",
          submitted_date: r.created_at ? new Date(r.created_at).toISOString().split('T')[0] : "",
          priority: r.priority || "medium",
          description: r.description || "",
          details: { service_type: r.service_type, client: r.client?.name },
        })) : []),
        ...(Array.isArray(meetingData.requests) ? meetingData.requests.map((r: any) => ({
          id: r.id,
          type: "meeting" as const,
          reference_number: r.request_number || `MTG-${r.id}`,
          title: r.title || "Meeting Request",
          submitted_by: r.requested_by_user?.full_name || "Unknown",
          staff_number: r.requested_by_user?.staff_number || "N/A",
          department: r.requested_by_user?.department_name || "N/A",
          location: r.location || "N/A",
          status: r.status || "pending",
          submitted_date: r.created_at ? new Date(r.created_at).toISOString().split('T')[0] : "",
          priority: r.priority || "medium",
          description: r.description || "",
          details: { meeting_date: r.meeting_date, attendees: r.attendees },
        })) : []),
        ...(Array.isArray(cardData.requests) ? cardData.requests.map((r: any) => ({
          id: r.id,
          type: "card" as const,
          reference_number: r.request_number || `CARD-${r.id}`,
          title: "Business Card Request",
          submitted_by: r.requested_by_user?.full_name || "Unknown",
          staff_number: r.requested_by_user?.staff_number || "N/A",
          department: r.requested_by_user?.department_name || "N/A",
          location: r.location?.name || "N/A",
          status: r.status || "pending",
          submitted_date: r.created_at ? new Date(r.created_at).toISOString().split('T')[0] : "",
          priority: "medium",
          description: r.purpose || "",
          details: { quantity: r.quantity, design_type: r.design_type },
        })) : []),
        ...(Array.isArray(flightData.requests) ? flightData.requests.map((r: any) => ({
          id: r.id,
          type: "flight" as const,
          reference_number: r.request_number || `FLIGHT-${r.id}`,
          title: `Flight - ${r.destination || "Travel"}`,
          submitted_by: r.requested_by_user?.full_name || "Unknown",
          staff_number: r.requested_by_user?.staff_number || "N/A",
          department: r.requested_by_user?.department_name || "N/A",
          location: "N/A",
          status: r.status || "pending",
          submitted_date: r.created_at ? new Date(r.created_at).toISOString().split('T')[0] : "",
          priority: "high",
          description: r.purpose || "",
          details: { destination: r.destination, departure_date: r.departure_date },
        })) : []),
        ...(Array.isArray(hotelData.requests) ? hotelData.requests.map((r: any) => ({
          id: r.id,
          type: "hotel" as const,
          reference_number: r.request_number || `HOTEL-${r.id}`,
          title: `Hotel - ${r.hotel_name || "Accommodation"}`,
          submitted_by: r.requested_by_user?.full_name || "Unknown",
          staff_number: r.requested_by_user?.staff_number || "N/A",
          department: r.requested_by_user?.department_name || "N/A",
          location: r.hotel_location || "N/A",
          status: r.status || "pending",
          submitted_date: r.created_at ? new Date(r.created_at).toISOString().split('T')[0] : "",
          priority: "medium",
          description: r.purpose || "",
          details: { hotel_name: r.hotel_name, check_in: r.check_in_date, check_out: r.check_out_date },
        })) : []),
      ]

      setRequests(allRequests)
    } catch (error) {
      console.error("Error fetching requests:", error)
      setRequests([])
    } finally {
      setLoading(false)
    }
  }

  const getRequestIcon = (type: string) => {
    switch (type) {
      case "pest":
        return <Bug className="h-4 w-4" />
      case "meeting":
        return <Calendar className="h-4 w-4" />
      case "hotel":
        return <Hotel className="h-4 w-4" />
      case "flight":
        return <Plane className="h-4 w-4" />
      case "card":
        return <CreditCard className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <Badge className="bg-green-500">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Approved
          </Badge>
        )
      case "pending":
        return (
          <Badge className="bg-yellow-500">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        )
      case "rejected":
        return (
          <Badge variant="destructive">
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        )
      default:
        return <Badge>{status}</Badge>
    }
  }

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "high":
        return <Badge variant="destructive">High</Badge>
      case "medium":
        return <Badge className="bg-orange-500">Medium</Badge>
      case "low":
        return <Badge variant="outline">Low</Badge>
      default:
        return <Badge>{priority}</Badge>
    }
  }

  const filteredRequests =
    activeTab === "all" ? requests : requests.filter((r) => r.status === activeTab)

  const requestCounts = {
    all: requests.length,
    pending: requests.filter((r) => r.status === "pending").length,
    approved: requests.filter((r) => r.status === "approved").length,
    rejected: requests.filter((r) => r.status === "rejected").length,
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading requests...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">All Requests</h1>
        <p className="text-muted-foreground">Overview of all department requests across categories</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{requestCounts.all}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{requestCounts.pending}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approved</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{requestCounts.approved}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rejected</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{requestCounts.rejected}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approval Rate</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {requestCounts.all > 0
                ? Math.round((requestCounts.approved / requestCounts.all) * 100)
                : 0}
              %
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Requests Table */}
      <Card>
        <CardHeader>
          <CardTitle>Request Details</CardTitle>
          <CardDescription>All requests submitted by your department</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="all">
                All ({requestCounts.all})
              </TabsTrigger>
              <TabsTrigger value="pending">
                Pending ({requestCounts.pending})
              </TabsTrigger>
              <TabsTrigger value="approved">
                Approved ({requestCounts.approved})
              </TabsTrigger>
              <TabsTrigger value="rejected">
                Rejected ({requestCounts.rejected})
              </TabsTrigger>
            </TabsList>

            <TabsContent value={activeTab} className="mt-4">
              {filteredRequests.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No requests found</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Submitted By</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRequests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getRequestIcon(request.type)}
                            <span className="capitalize">{request.type}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {request.reference_number}
                        </TableCell>
                        <TableCell className="max-w-xs truncate">{request.title}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{request.submitted_by}</p>
                            <p className="text-xs text-muted-foreground">{request.staff_number}</p>
                          </div>
                        </TableCell>
                        <TableCell>{request.location}</TableCell>
                        <TableCell>{new Date(request.submitted_date).toLocaleDateString()}</TableCell>
                        <TableCell>{getPriorityBadge(request.priority)}</TableCell>
                        <TableCell>{getStatusBadge(request.status)}</TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedRequest(request)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Request Detail Dialog */}
      <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedRequest && getRequestIcon(selectedRequest.type)}
              {selectedRequest?.title}
            </DialogTitle>
            <DialogDescription>
              {selectedRequest?.reference_number} • Submitted on{" "}
              {selectedRequest && new Date(selectedRequest.submitted_date).toLocaleDateString()}
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                {getStatusBadge(selectedRequest.status)}
                {getPriorityBadge(selectedRequest.priority)}
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-3">Request Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Submitted By</p>
                    <p className="font-medium">{selectedRequest.submitted_by}</p>
                    <p className="text-xs text-muted-foreground">{selectedRequest.staff_number}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Department</p>
                    <p className="font-medium">{selectedRequest.department}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Location</p>
                    <p className="font-medium">{selectedRequest.location}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Request Type</p>
                    <p className="font-medium capitalize">{selectedRequest.type}</p>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-2">Description</h4>
                <p className="text-sm">{selectedRequest.description}</p>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-3">Additional Details</h4>
                <div className="bg-muted rounded-lg p-4">
                  <pre className="text-sm whitespace-pre-wrap">
                    {JSON.stringify(selectedRequest.details, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
