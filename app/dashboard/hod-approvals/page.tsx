"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Eye, 
  Bug, 
  Calendar, 
  CreditCard,
  User,
  MapPin,
  Calendar as CalendarIcon,
  AlertCircle
} from "lucide-react"
import Link from "next/link"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface Request {
  id: string
  type: "pest" | "meeting" | "card"
  request_number?: string
  requested_by_user?: {
    full_name: string
    email: string
    departments?: {
      name: string
    }
    locations?: {
      name: string
      region?: string
    }
  }
  department?: {
    name: string
  }
  custom_department_name?: string
  location?: {
    name: string
    region?: string
  }
  status: string
  created_at: string
  description?: string
  services?: any[]
  meeting_date?: string
  purpose?: string
  hod_approved?: boolean
  hod_approval_date?: string
  hod_comments?: string
}

export default function HODApprovalsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [requests, setRequests] = useState<Request[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null)
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(null)
  const [comments, setComments] = useState("")
  const [processing, setProcessing] = useState(false)
  const [hodInfo, setHodInfo] = useState<any>(null)
  const [activeTab, setActiveTab] = useState<"all" | "pest" | "meeting" | "card">("all")
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all")

  useEffect(() => {
    if (user?.id) {
      fetchPendingRequests()
    }
  }, [user, statusFilter])

  const fetchPendingRequests = async () => {
    try {
      setLoading(true)
      
      // Fetch requests for HOD's department and location with status filter
      const url = `/api/hod-approvals?status=${statusFilter}`
      const response = await fetch(url)
      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to fetch requests")
      }

      const { pest, meeting, card } = result.data

      // Combine all requests with type indicator
      const pestRequests = (pest || []).map((req: any) => ({ ...req, type: "pest" as const }))
      const meetingRequests = (meeting || []).map((req: any) => ({ ...req, type: "meeting" as const }))
      const cardRequests = (card || []).map((req: any) => ({ ...req, type: "card" as const }))

      const allRequests = [...pestRequests, ...meetingRequests, ...cardRequests]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

      setRequests(allRequests)
      setHodInfo(result.hod_info)
      
      console.log(`[HOD Approvals] Loaded ${allRequests.length} requests (Filter: ${statusFilter})`, result.hod_info)
    } catch (error) {
      console.error("Error fetching requests:", error)
      toast({
        title: "Error",
        description: "Failed to load pending requests",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleApprovalAction = async () => {
    if (!selectedRequest || !actionType) return

    setProcessing(true)
    try {
      const response = await fetch('/api/approvals', {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: actionType,
          request_type: selectedRequest.type,
          request_id: selectedRequest.id,
          comments: comments,
        }),
      })

      const result = await response.json()

      if (response.ok && result.success) {
        toast({
          title: actionType === "approve" ? "Request Approved" : "Request Rejected",
          description: `The ${selectedRequest.type} request has been ${actionType}d successfully`,
        })
        
        // Refresh the list
        fetchPendingRequests()
        
        // Close dialog
        setSelectedRequest(null)
        setActionType(null)
        setComments("")
      } else {
        throw new Error(result.error || `Failed to ${actionType} request`)
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || `Failed to ${actionType} request`,
        variant: "destructive",
      })
    } finally {
      setProcessing(false)
    }
  }

  const openApprovalDialog = (request: Request, action: "approve" | "reject") => {
    setSelectedRequest(request)
    setActionType(action)
    setComments("")
  }

  const getRequestIcon = (type: string) => {
    switch (type) {
      case "pest": return <Bug className="h-4 w-4" />
      case "meeting": return <Calendar className="h-4 w-4" />
      case "card": return <CreditCard className="h-4 w-4" />
      default: return null
    }
  }

  const getRequestLink = (request: Request) => {
    switch (request.type) {
      case "pest": return `/dashboard/pest-requests/${request.id}`
      case "meeting": return `/dashboard/meeting-requests/${request.id}`
      case "card": return `/dashboard/card-requests/${request.id}`
      default: return "#"
    }
  }

  const renderRequestsTable = (filteredRequests: Request[]) => {
    if (filteredRequests.length === 0) {
      return (
        <div className="py-12 text-center">
          <CheckCircle2 className="h-12 w-12 mx-auto mb-4 text-green-500 opacity-50" />
          <h3 className="text-lg font-semibold mb-2">No Pending Requests</h3>
          <p className="text-muted-foreground">
            There are no pending requests in this category.
          </p>
        </div>
      )
    }

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Type</TableHead>
            <TableHead>Request ID</TableHead>
            <TableHead>Requested By</TableHead>
            <TableHead>Department</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Details</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredRequests.map((request) => (
            <TableRow key={`${request.type}-${request.id}`}>
              <TableCell>
                <div className="flex items-center gap-2">
                  {getRequestIcon(request.type)}
                  <span className="capitalize">{request.type}</span>
                </div>
              </TableCell>
              <TableCell className="font-medium">
                {request.request_number || `#${String(request.id).slice(0, 8)}`}
              </TableCell>
              <TableCell>
                <div>
                  <div className="font-medium">
                    {request.requested_by_user?.full_name || "N/A"}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {request.requested_by_user?.email || ""}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                {request.requested_by_user?.departments?.name || 
                 request.department?.name || 
                 request.custom_department_name || 
                 "N/A"}
              </TableCell>
              <TableCell>
                {request.requested_by_user?.locations?.name || 
                 request.location?.name || 
                 "N/A"}
                {(request.requested_by_user?.locations?.region || request.location?.region) && (
                  <div className="text-xs text-muted-foreground">
                    {request.requested_by_user?.locations?.region || request.location?.region}
                  </div>
                )}
              </TableCell>
              <TableCell>
                {new Date(request.created_at).toLocaleDateString()}
              </TableCell>
              <TableCell>
                {request.type === "pest" && request.services && (
                  <div className="text-sm">
                    {request.services.length} service(s)
                  </div>
                )}
                {request.type === "meeting" && (
                  <div className="text-sm">
                    {request.meeting_date ? new Date(request.meeting_date).toLocaleDateString() : "N/A"}
                  </div>
                )}
                {request.type === "card" && (
                  <div className="text-sm">Business Card</div>
                )}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    asChild
                  >
                    <Link href={getRequestLink(request)}>
                      <Eye className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => openApprovalDialog(request, "approve")}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                    Approve
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => openApprovalDialog(request, "reject")}
                  >
                    <XCircle className="h-4 w-4 mr-1" />
                    Reject
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Clock className="h-12 w-12 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Loading pending requests...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">HOD Approvals</h1>
        <p className="text-muted-foreground mt-2">
          Review and approve requests from your department staff
          {hodInfo?.is_head_office ? " across all locations" : " in your location"}
        </p>
      </div>

      {/* Info card showing scope */}
      {hodInfo && (
        <Card className="border-blue-200 bg-blue-50/50 dark:bg-blue-950/20">
          <CardContent className="py-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <p className="font-medium text-blue-900 dark:text-blue-100">
                  {hodInfo.is_head_office ? "Head Office Approval Scope" : "Regional Approval Scope"}
                </p>
                <p className="text-sm text-blue-800 dark:text-blue-200 mt-1">
                  {hodInfo.is_head_office 
                    ? "As a Head Office HOD, you can approve requests from your department across all locations."
                    : "As a Regional HOD, you can approve requests from your department at your location only."}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {requests.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <CheckCircle2 className="h-12 w-12 mx-auto mb-4 text-green-500" />
              <h3 className="text-lg font-semibold mb-2">
                {statusFilter === "pending" ? "All Caught Up!" : "No Requests Found"}
              </h3>
              <p className="text-muted-foreground">
                {statusFilter === "pending" 
                  ? "There are no pending requests requiring your approval at this time."
                  : statusFilter === "approved"
                  ? "No approved requests found in your department."
                  : statusFilter === "rejected"
                  ? "No rejected requests found in your department."
                  : "No requests found matching your criteria."}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Department Requests</CardTitle>
                <CardDescription>
                  {statusFilter === "pending" && "Requests from staff in your department awaiting approval"}
                  {statusFilter === "approved" && "Requests you have approved"}
                  {statusFilter === "rejected" && "Requests you have rejected"}
                  {statusFilter === "all" && "All requests from your department staff"}
                </CardDescription>
              </div>
              {/* Status Filter Buttons */}
              <div className="flex gap-2">
                <Button
                  variant={statusFilter === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter("all")}
                >
                  All
                </Button>
                <Button
                  variant={statusFilter === "pending" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter("pending")}
                >
                  <Clock className="h-4 w-4 mr-2" />
                  Pending
                </Button>
                <Button
                  variant={statusFilter === "approved" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter("approved")}
                  className="text-green-600 hover:text-green-700 dark:text-green-400"
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Approved
                </Button>
                <Button
                  variant={statusFilter === "rejected" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter("rejected")}
                  className="text-red-600 hover:text-red-700 dark:text-red-400"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Rejected
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
              <TabsList className="grid w-full grid-cols-4 mb-4">
                <TabsTrigger value="all" className="flex items-center gap-2">
                  All
                  <Badge variant="secondary" className="ml-auto">
                    {requests.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="pest" className="flex items-center gap-2">
                  <Bug className="h-4 w-4" />
                  Pest
                  <Badge variant="secondary" className="ml-auto">
                    {requests.filter(r => r.type === "pest").length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="meeting" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Meeting
                  <Badge variant="secondary" className="ml-auto">
                    {requests.filter(r => r.type === "meeting").length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="card" className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  Cards
                  <Badge variant="secondary" className="ml-auto">
                    {requests.filter(r => r.type === "card").length}
                  </Badge>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="all">
                {renderRequestsTable(requests)}
              </TabsContent>

              <TabsContent value="pest">
                {renderRequestsTable(requests.filter(r => r.type === "pest"))}
              </TabsContent>

              <TabsContent value="meeting">
                {renderRequestsTable(requests.filter(r => r.type === "meeting"))}
              </TabsContent>

              <TabsContent value="card">
                {renderRequestsTable(requests.filter(r => r.type === "card"))}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Approval/Rejection Dialog */}
      <Dialog open={!!selectedRequest && !!actionType} onOpenChange={(open) => {
        // Only clear state when dialog is being closed to avoid update loops
        if (!open) {
          setSelectedRequest(null)
          setActionType(null)
          setComments("")
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === "approve" ? "Approve Request" : "Reject Request"}
            </DialogTitle>
            <DialogDescription>
              {actionType === "approve" 
                ? "Approving this request will forward it to the Marketing department for processing."
                : "Rejecting this request will prevent further processing. Please provide a reason."}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {selectedRequest && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium">Request Type:</span>
                  <Badge variant="outline" className="capitalize">
                    {selectedRequest.type}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium">Requested By:</span>
                  <span>{selectedRequest.requested_by_user?.full_name}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium">Date:</span>
                  <span>{new Date(selectedRequest.created_at).toLocaleString()}</span>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="comments">
                Comments {actionType === "reject" && <span className="text-destructive">*</span>}
              </Label>
              <Textarea
                id="comments"
                placeholder={
                  actionType === "approve"
                    ? "Add any comments or instructions (optional)"
                    : "Please explain why this request is being rejected"
                }
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setSelectedRequest(null)
                setActionType(null)
                setComments("")
              }}
              disabled={processing}
            >
              Cancel
            </Button>
            <Button
              variant={actionType === "approve" ? "default" : "destructive"}
              onClick={handleApprovalAction}
              disabled={processing || (actionType === "reject" && !comments.trim())}
            >
              {processing ? "Processing..." : actionType === "approve" ? "Approve" : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
