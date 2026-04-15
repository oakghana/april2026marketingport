"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CheckCircle, XCircle, Clock, AlertCircle, Plane, Hotel } from "lucide-react"

export default function DirectorApprovalsPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [pendingApprovals, setPendingApprovals] = useState([])
  const [approvedRequests, setApprovedRequests] = useState([])
  const [dataLoading, setDataLoading] = useState(true)

  useEffect(() => {
    // Check if user is director
    if (!loading && user) {
      if (user.role_name !== "director") {
        router.push("/dashboard")
      } else {
        fetchDirectorApprovals()
      }
    }
  }, [user, loading, router])

  const fetchDirectorApprovals = async () => {
    try {
      const [pendingRes, approvedRes] = await Promise.all([
        fetch("/api/director-approvals/pending"),
        fetch("/api/director-approvals/approved"),
      ])

      if (pendingRes.ok) {
        const pendingData = await pendingRes.json()
        setPendingApprovals(pendingData.approvals || [])
      }

      if (approvedRes.ok) {
        const approvedData = await approvedRes.json()
        setApprovedRequests(approvedData.approvals || [])
      }
    } catch (error) {
      console.error("Error fetching director approvals:", error)
      setPendingApprovals([])
      setApprovedRequests([])
    } finally {
      setDataLoading(false)
    }
  }

  const handleApproval = async (requestId: string, action: 'approve' | 'reject', comments?: string) => {
    try {
      const response = await fetch(`/api/director-approvals/${requestId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, comments })
      })

      if (response.ok) {
        // Refresh the approvals
        fetchDirectorApprovals()
      }
    } catch (error) {
      console.error("Error processing director approval:", error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading director approvals...</p>
        </div>
      </div>
    )
  }

  if (!user || user.role_name !== "director") {
    return null
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Director Approvals</h1>
        <p className="text-muted-foreground mt-1">Review requests requiring director-level approval</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Approval</CardTitle>
            <Clock className="h-5 w-5 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{pendingApprovals.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Awaiting decision</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Flight Requests</CardTitle>
            <Plane className="h-5 w-5 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {pendingApprovals.filter((req: any) => req.type === 'flight').length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Pending flights</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Hotel Requests</CardTitle>
            <Hotel className="h-5 w-5 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {pendingApprovals.filter((req: any) => req.type === 'hotel').length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Pending hotels</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Approved Today</CardTitle>
            <CheckCircle className="h-5 w-5 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {approvedRequests.filter((req: any) => 
                new Date(req.approved_date).toDateString() === new Date().toDateString()
              ).length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Today's approvals</p>
          </CardContent>
        </Card>
      </div>

      {/* Approval Tabs */}
      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">
            Pending
            <Badge variant="secondary" className="ml-2">
              {pendingApprovals.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Director Approvals</CardTitle>
              <CardDescription>
                Requests from Head Office Marketing Team and processed Head Office requests
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {pendingApprovals.map((request: any) => (
                  <DirectorApprovalCard 
                    key={request.id} 
                    request={request} 
                    onApproval={handleApproval}
                  />
                ))}
                {pendingApprovals.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">No pending approvals</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="approved" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Approved Requests</CardTitle>
              <CardDescription>Recently approved requests by Director</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {approvedRequests.map((request: any) => (
                  <div key={request.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-medium text-foreground">{request.title}</h3>
                          <Badge variant="outline">{request.type}</Badge>
                          <Badge variant="default">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Approved
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="font-mono">{request.id}</span>
                          <span>•</span>
                          <span>By: {request.requester_name}</span>
                          <span>•</span>
                          <span>{request.location}</span>
                          <span>•</span>
                          <span className="font-medium text-foreground">{request.amount}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Approved by Director on {new Date(request.approved_date).toLocaleDateString()}
                        </p>
                      </div>
                      <Button size="sm" variant="outline">
                        View Details
                      </Button>
                    </div>
                  </div>
                ))}
                {approvedRequests.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">No approved requests</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function DirectorApprovalCard({ 
  request, 
  onApproval 
}: { 
  request: any
  onApproval: (id: string, action: 'approve' | 'reject', comments?: string) => void 
}) {
  const [comments, setComments] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)

  const handleApprove = async () => {
    setIsProcessing(true)
    await onApproval(request.id, 'approve', comments)
    setIsProcessing(false)
    setComments("")
  }

  const handleReject = async () => {
    if (!comments.trim()) {
      alert("Please provide rejection reason")
      return
    }
    setIsProcessing(true)
    await onApproval(request.id, 'reject', comments)
    setIsProcessing(false)
    setComments("")
  }

  return (
    <div className="border rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="font-medium text-foreground">{request.title}</h3>
            <Badge variant="outline">{request.type}</Badge>
            {request.type === 'flight' && <Badge variant="secondary"><Plane className="h-3 w-3 mr-1" />Flight</Badge>}
            {request.type === 'hotel' && <Badge variant="secondary"><Hotel className="h-3 w-3 mr-1" />Hotel</Badge>}
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
            <span className="font-mono">{request.id}</span>
            <span>•</span>
            <span>{request.requester_name}</span>
            <span>•</span>
            <span>{request.location}</span>
            <span>•</span>
            <span>{new Date(request.created_at).toLocaleDateString()}</span>
          </div>
          <p className="text-sm text-muted-foreground">{request.description}</p>
        </div>
      </div>

      <div className="space-y-3">
        <textarea
          className="w-full p-2 border rounded text-sm"
          placeholder="Add comments (required for rejection)..."
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          rows={2}
        />
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={handleReject}
            disabled={isProcessing}
            size="sm"
          >
            <XCircle className="h-4 w-4 mr-2" />
            Reject
          </Button>
          <Button 
            onClick={handleApprove}
            disabled={isProcessing}
            size="sm"
          >
            <CheckCircle className="h-4 w-4 mr-2" />
            Approve
          </Button>
        </div>
      </div>
    </div>
  )
}
