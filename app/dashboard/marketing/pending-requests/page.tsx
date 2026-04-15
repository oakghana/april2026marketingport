"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import {
  CheckCircle2,
  Clock,
  Eye,
  Bug,
  Calendar,
  CreditCard,
  AlertCircle,
  UserPlus,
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
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface Request {
  id: string
  type: "pest" | "meeting" | "card"
  request_number?: string
  requested_by_user?: {
    full_name: string
    email: string
  }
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
  assigned_to?: string
}

export default function MarketingPendingRequestsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [requests, setRequests] = useState<Request[]>([])
  const [loading, setLoading] = useState(true)
  const [teamMembers, setTeamMembers] = useState<any[]>([])
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null)
  const [selectedMember, setSelectedMember] = useState("")
  const [assigning, setAssigning] = useState(false)
  const [marketingInfo, setMarketingInfo] = useState<any>(null)

  useEffect(() => {
    if (user?.id) {
      fetchPendingRequests()
      fetchTeamMembers()
    }
  }, [user])

  const fetchPendingRequests = async () => {
    try {
      setLoading(true)

      const response = await fetch("/api/marketing/pending-requests")
      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to fetch requests")
      }

      const { pest, meeting, card } = result.data

      // Combine all requests with type indicator
      const pestRequests = (pest || []).map((req: any) => ({ ...req, type: "pest" as const }))
      const meetingRequests = (meeting || []).map((req: any) => ({ ...req, type: "meeting" as const }))
      const cardRequests = (card || []).map((req: any) => ({ ...req, type: "card" as const }))

      const allRequests = [...pestRequests, ...meetingRequests, ...cardRequests].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )

      setRequests(allRequests)
      setMarketingInfo(result.marketing_info)

      console.log(`[Marketing Pending] Loaded ${allRequests.length} requests`, result.marketing_info)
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

  const fetchTeamMembers = async () => {
    try {
      const response = await fetch("/api/marketing/team-members")
      const result = await response.json()
      if (result.success) {
        setTeamMembers(result.data || [])
      }
    } catch (error) {
      console.error("Error fetching team members:", error)
    }
  }

  const handleAssign = async () => {
    if (!selectedMember || !selectedRequest) return

    setAssigning(true)
    try {
      const response = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "assign",
          request_type: selectedRequest.type,
          request_id: selectedRequest.id,
          assigned_to: selectedMember,
        }),
      })

      const result = await response.json()

      if (response.ok && result.success) {
        toast({
          title: "Request Assigned",
          description: "The request has been assigned successfully",
        })
        setAssignDialogOpen(false)
        setSelectedRequest(null)
        setSelectedMember("")
        fetchPendingRequests()
      } else {
        throw new Error(result.error || "Failed to assign request")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to assign request",
        variant: "destructive",
      })
    } finally {
      setAssigning(false)
    }
  }

  const getRequestIcon = (type: string) => {
    switch (type) {
      case "pest":
        return <Bug className="h-4 w-4" />
      case "meeting":
        return <Calendar className="h-4 w-4" />
      case "card":
        return <CreditCard className="h-4 w-4" />
      default:
        return null
    }
  }

  const getRequestLink = (request: Request) => {
    switch (request.type) {
      case "pest":
        return `/dashboard/pest-requests/${request.id}`
      case "meeting":
        return `/dashboard/meeting-requests/${request.id}`
      case "card":
        return `/dashboard/card-requests/${request.id}`
      default:
        return "#"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "completed":
        return "bg-green-500/10 text-green-700 dark:text-green-400"
      case "pending":
        return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
      case "hod-approved":
      case "approved":
        return "bg-purple-500/10 text-purple-700 dark:text-purple-400"
      case "assigned":
      case "in progress":
        return "bg-blue-500/10 text-blue-700 dark:text-blue-400"
      default:
        return "bg-gray-500/10 text-gray-700 dark:text-gray-400"
    }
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
        <h1 className="text-3xl font-bold">Marketing Pending Requests</h1>
        <p className="text-muted-foreground mt-2">
          {marketingInfo?.is_head_office
            ? "View and assign all staff requests across locations (including pre-HOD approval)"
            : "View and assign requests from your location"}
        </p>
      </div>

      {/* Info card showing scope */}
      {marketingInfo && (
        <Card className="border-blue-200 bg-blue-50/50 dark:bg-blue-950/20">
          <CardContent className="py-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <p className="font-medium text-blue-900 dark:text-blue-100">
                  {marketingInfo.is_head_office ? "Head Office Marketing Scope" : "Regional Marketing Scope"}
                </p>
                <p className="text-sm text-blue-800 dark:text-blue-200 mt-1">
                  {marketingInfo.is_head_office
                    ? "You can view and assign ALL staff requests, even if HOD has not yet approved. This allows proactive handling of time-sensitive requests."
                    : "You can view and assign requests from staff at your location for early planning and preparation."}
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
              <h3 className="text-lg font-semibold mb-2">All Caught Up!</h3>
              <p className="text-muted-foreground">There are no pending requests at this time.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Pending Requests ({requests.length})</CardTitle>
            <CardDescription>Requests ready for marketing assignment and execution</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Request ID</TableHead>
                  <TableHead>Requested By</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>HOD Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={`${request.type}-${request.id}`}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getRequestIcon(request.type)}
                        <span className="capitalize">{request.type}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">
                      {request.request_number || `#${request.id.slice(0, 8)}`}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{request.requested_by_user?.full_name || "N/A"}</div>
                        <div className="text-sm text-muted-foreground">
                          {request.requested_by_user?.email || ""}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {request.location?.name || "N/A"}
                      {request.location?.region && (
                        <div className="text-xs text-muted-foreground">{request.location.region}</div>
                      )}
                    </TableCell>
                    <TableCell>{new Date(request.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(request.status)}>
                        {request.status === "hod-approved" ? "HOD Approved" : request.status || "Pending"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {request.hod_approved === true ? (
                        <Badge className="bg-green-500/10 text-green-700">Approved</Badge>
                      ) : request.hod_approved === false ? (
                        <Badge className="bg-red-500/10 text-red-700">Rejected</Badge>
                      ) : (
                        <Badge className="bg-yellow-500/10 text-yellow-700">Pending</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={getRequestLink(request)}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        {!request.assigned_to && (
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => {
                              setSelectedRequest(request)
                              setAssignDialogOpen(true)
                            }}
                          >
                            <UserPlus className="h-4 w-4 mr-1" />
                            Assign
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Assignment Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Request to Team Member</DialogTitle>
            <DialogDescription>Select a team member to handle this request.</DialogDescription>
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
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="team-member">Team Member</Label>
              <Select value={selectedMember} onValueChange={setSelectedMember}>
                <SelectTrigger id="team-member">
                  <SelectValue placeholder="Select a team member" />
                </SelectTrigger>
                <SelectContent>
                  {teamMembers.map((member) => (
                    <SelectItem key={member.user_id} value={member.user_id}>
                      {member.user_name} - {member.role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setAssignDialogOpen(false)
                setSelectedRequest(null)
                setSelectedMember("")
              }}
              disabled={assigning}
            >
              Cancel
            </Button>
            <Button onClick={handleAssign} disabled={!selectedMember || assigning}>
              {assigning ? "Assigning..." : "Assign Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
