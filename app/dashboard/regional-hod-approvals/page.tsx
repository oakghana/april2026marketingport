"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Check, X, Clock, Users } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface PestRequest {
  id: string
  service_type: string
  business_name: string
  location: string
  created_at: string
  total_estimate: number | null
  assigned_team_member: string | null
  team_member_profile?: {
    first_name: string
    last_name: string
  }
  regional_processed_by_profile?: {
    first_name: string
    last_name: string
  }
}

interface ApprovalDialogProps {
  request: PestRequest | null
  isOpen: boolean
  onClose: () => void
  action: 'approve' | 'reject' | null
  onConfirm: (comments: string) => void
}

function ApprovalDialog({ request, isOpen, onClose, action, onConfirm }: ApprovalDialogProps) {
  const [comments, setComments] = useState("")

  const handleSubmit = () => {
    onConfirm(comments)
    setComments("")
  }

  if (!request) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {action === 'approve' ? 'Approve' : 'Reject'} Team Assignment
          </DialogTitle>
          <DialogDescription>
            Team assignment for {request.business_name} - {request.service_type}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <p><strong>Assigned Team Member:</strong> {request.team_member_profile?.first_name} {request.team_member_profile?.last_name}</p>
            <p><strong>Assigned By:</strong> {request.regional_processed_by_profile?.first_name} {request.regional_processed_by_profile?.last_name}</p>
          </div>
          <div>
            <label className="text-sm font-medium">Comments</label>
            <Textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder={action === 'approve' ? 'Any additional instructions...' : 'Reason for rejection...'}
              className="mt-1"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            variant={action === 'approve' ? 'default' : 'destructive'}
          >
            {action === 'approve' ? 'Approve' : 'Reject'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function RegionalHODApprovalsPage() {
  const [requests, setRequests] = useState<PestRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedRequest, setSelectedRequest] = useState<PestRequest | null>(null)
  const [dialogAction, setDialogAction] = useState<'approve' | 'reject' | null>(null)
  const [showDialog, setShowDialog] = useState(false)
  const { toast } = useToast()

  const fetchRequests = async () => {
    try {
      const response = await fetch('/api/regional-hod/pending-approvals')
      if (!response.ok) throw new Error('Failed to fetch requests')
      const data = await response.json()
      setRequests(data)
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load requests"
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRequests()
  }, [])

  const handleApproval = async (action: 'approve' | 'reject', comments: string) => {
    if (!selectedRequest) return

    try {
      const response = await fetch(`/api/regional-hod/approve-team/${selectedRequest.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action, comments }),
      })

      if (!response.ok) throw new Error('Failed to process approval')

      const result = await response.json()
      toast({
        title: "Success",
        description: result.message
      })

      setShowDialog(false)
      setSelectedRequest(null)
      setDialogAction(null)
      fetchRequests()
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to process approval"
      })
    }
  }

  const openApprovalDialog = (request: PestRequest, action: 'approve' | 'reject') => {
    setSelectedRequest(request)
    setDialogAction(action)
    setShowDialog(true)
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">Regional HOD - Team Assignment Approvals</h1>
        <p className="text-muted-foreground">
          Approve or reject team assignments for pest control requests
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{requests.length}</div>
            <p className="text-xs text-muted-foreground">
              Team assignments awaiting approval
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${requests.reduce((sum, req) => sum + (req.total_estimate || 0), 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Combined estimated value
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Assigned Teams</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set(requests.map(req => req.assigned_team_member)).size}
            </div>
            <p className="text-xs text-muted-foreground">
              Unique team members assigned
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Requests List */}
      <div className="space-y-4">
        {requests.length === 0 ? (
          <Card>
            <CardContent className="flex items-center justify-center py-8">
              <p className="text-muted-foreground">No team assignments pending approval</p>
            </CardContent>
          </Card>
        ) : (
          requests.map((request) => (
            <Card key={request.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{request.business_name}</CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      {request.service_type}
                    </Badge>
                    <Badge variant="secondary">
                      Team Assigned
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Location</p>
                    <p className="font-medium">{request.location}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Assigned Team Member</p>
                    <p className="font-medium">
                      {request.team_member_profile?.first_name} {request.team_member_profile?.last_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Assigned By</p>
                    <p className="font-medium">
                      {request.regional_processed_by_profile?.first_name} {request.regional_processed_by_profile?.last_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Estimated Value</p>
                    <p className="font-medium">
                      {request.total_estimate ? `$${request.total_estimate.toLocaleString()}` : 'TBD'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    Request created: {new Date(request.created_at).toLocaleDateString()}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openApprovalDialog(request, 'reject')}
                    >
                      <X className="h-4 w-4 mr-1" />
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => openApprovalDialog(request, 'approve')}
                    >
                      <Check className="h-4 w-4 mr-1" />
                      Approve
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <ApprovalDialog
        request={selectedRequest}
        isOpen={showDialog}
        onClose={() => {
          setShowDialog(false)
          setSelectedRequest(null)
          setDialogAction(null)
        }}
        action={dialogAction}
        onConfirm={handleApproval}
      />
    </div>
  )
}
