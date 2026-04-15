"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CheckCircle, XCircle, Eye, Users, FileText, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

interface ApprovalRequest {
  id: string
  request_number: string | null
  type: "pest" | "meeting" | "card" | "flight"
  title: string
  description: string | null
  requested_by: string
  requester_name: string | null
  department: string | null
  location: string | null
  status: string
  hod_approved: boolean
  hod_approval_date: string | null
  hod_name: string | null
  created_at: string
}

interface TeamMember {
  id: string
  full_name: string
  email: string
}

export default function ApprovalQueuePage() {
  const { toast } = useToast()
  const router = useRouter()
  const [requests, setRequests] = useState<ApprovalRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [selectedRequestType, setSelectedRequestType] = useState<string>("all")
  
  // Assignment dialog state
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [assigningRequest, setAssigningRequest] = useState<ApprovalRequest | null>(null)
  const [selectedTeamMember, setSelectedTeamMember] = useState<string>("")
  const [assignmentNotes, setAssignmentNotes] = useState("")

  useEffect(() => {
    fetchApprovalQueue()
    fetchTeamMembers()
  }, [])

  const fetchTeamMembers = async () => {
    try {
      const response = await fetch("/api/users?role=marketing")
      if (response.ok) {
        const result = await response.json()
        setTeamMembers(result.data || [])
      }
    } catch (error) {
      console.error("Failed to fetch team members:", error)
    }
  }

  const fetchApprovalQueue = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/marketing/approval-queue")
      if (!response.ok) throw new Error("Failed to fetch approval queue")
      
      const result = await response.json()
      setRequests(result.data || [])
    } catch (error: any) {
      console.error("Error fetching approval queue:", error)
      toast({
        title: "Error",
        description: "Failed to load approval queue",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (request: ApprovalRequest) => {
    setProcessingId(request.id)
    try {
      const response = await fetch(`/api/${request.type}-requests/${request.id}/marketing-approval`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: true }),
      })

      if (!response.ok) throw new Error("Failed to approve request")

      toast({
        title: "Request Approved",
        description: "The request has been approved successfully",
      })
      fetchApprovalQueue()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to approve request",
        variant: "destructive",
      })
    } finally {
      setProcessingId(null)
    }
  }

  const handleReject = async (request: ApprovalRequest) => {
    setProcessingId(request.id)
    try {
      const response = await fetch(`/api/${request.type}-requests/${request.id}/marketing-approval`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: false, rejection_reason: "Rejected by Marketing Head" }),
      })

      if (!response.ok) throw new Error("Failed to reject request")

      toast({
        title: "Request Rejected",
        description: "The request has been rejected",
      })
      fetchApprovalQueue()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to reject request",
        variant: "destructive",
      })
    } finally {
      setProcessingId(null)
    }
  }

  const openAssignDialog = (request: ApprovalRequest) => {
    setAssigningRequest(request)
    setSelectedTeamMember("")
    setAssignmentNotes("")
    setAssignDialogOpen(true)
  }

  const handleAssign = async () => {
    if (!assigningRequest || !selectedTeamMember) {
      toast({
        title: "Error",
        description: "Please select a team member",
        variant: "destructive",
      })
      return
    }

    setProcessingId(assigningRequest.id)
    try {
      const response = await fetch(`/api/${assigningRequest.type}-requests/${assigningRequest.id}/assign`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assigned_to: selectedTeamMember,
          assignment_notes: assignmentNotes,
        }),
      })

      if (!response.ok) throw new Error("Failed to assign request")

      toast({
        title: "Request Assigned",
        description: "The request has been assigned to a team member",
      })
      setAssignDialogOpen(false)
      fetchApprovalQueue()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to assign request",
        variant: "destructive",
      })
    } finally {
      setProcessingId(null)
    }
  }

  const handleViewRequest = (request: ApprovalRequest) => {
    const typeMapping = {
      pest: "pest-requests",
      meeting: "meeting-requests",
      card: "card-requests",
      flight: "marketing/flights",
    }
    router.push(`/dashboard/${typeMapping[request.type]}/${request.id}`)
  }

  const handleGeneratePDF = (request: ApprovalRequest) => {
    // TODO: Implement PDF generation
    toast({
      title: "PDF Generation",
      description: "PDF generation feature coming soon",
    })
  }

  const filteredRequests = selectedRequestType === "all" 
    ? requests 
    : requests.filter(r => r.type === selectedRequestType)

  const getRequestTypeBadge = (type: string) => {
    const colors = {
      pest: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      meeting: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      card: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      flight: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
    }
    return colors[type as keyof typeof colors] || "bg-gray-100 text-gray-800"
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Approval Queue</h1>
          <p className="text-muted-foreground mt-1">
            Review and approve HOD-approved requests from all departments
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-lg px-4 py-2">
            {filteredRequests.length} Pending
          </Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>HOD Approved Requests</CardTitle>
              <CardDescription>
                Requests awaiting your approval and team assignment (includes staff and non-staff requests)
              </CardDescription>
            </div>
            <Select value={selectedRequestType} onValueChange={setSelectedRequestType}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="pest">Pest Control</SelectItem>
                <SelectItem value="meeting">Meetings</SelectItem>
                <SelectItem value="card">Business Cards</SelectItem>
                <SelectItem value="flight">Flights</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2">Loading approval queue...</span>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No requests awaiting approval</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Request #</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Title/Description</TableHead>
                  <TableHead>Requested By</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>HOD Approved</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRequests.map((request) => (
                  <TableRow key={`${request.type}-${request.id}`}>
                    <TableCell className="font-medium">
                      {request.request_number || request.id.slice(0, 8)}
                    </TableCell>
                    <TableCell>
                      <Badge className={getRequestTypeBadge(request.type)}>
                        {request.type.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {request.title || request.description || "No description"}
                    </TableCell>
                    <TableCell>{request.requester_name || "Unknown"}</TableCell>
                    <TableCell>{request.department || "N/A"}</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge variant="outline" className="w-fit">
                          {request.hod_name || "HOD"}
                        </Badge>
                        {request.hod_approval_date && (
                          <span className="text-xs text-muted-foreground">
                            {new Date(request.hod_approval_date).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {new Date(request.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openAssignDialog(request)}
                          disabled={processingId === request.id}
                        >
                          <Users className="mr-1 h-3 w-3" />
                          Assign
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleViewRequest(request)}
                        >
                          <Eye className="mr-1 h-3 w-3" />
                          View
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleGeneratePDF(request)}
                        >
                          <FileText className="mr-1 h-3 w-3" />
                          PDF
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleApprove(request)}
                          disabled={processingId === request.id}
                        >
                          {processingId === request.id ? (
                            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                          ) : (
                            <CheckCircle className="mr-1 h-3 w-3" />
                          )}
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleReject(request)}
                          disabled={processingId === request.id}
                        >
                          <XCircle className="mr-1 h-3 w-3" />
                          Reject
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Assignment Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Request to Team Member</DialogTitle>
            <DialogDescription>
              Select a team member to handle this request
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="team-member">Team Member</Label>
              <Select value={selectedTeamMember} onValueChange={setSelectedTeamMember}>
                <SelectTrigger id="team-member">
                  <SelectValue placeholder="Select team member" />
                </SelectTrigger>
                <SelectContent>
                  {teamMembers.map((member) => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.full_name} ({member.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Assignment Notes (Optional)</Label>
              <Textarea
                id="notes"
                value={assignmentNotes}
                onChange={(e) => setAssignmentNotes(e.target.value)}
                placeholder="Add any special instructions..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAssign} disabled={!selectedTeamMember || processingId !== null}>
              {processingId ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Assign Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
