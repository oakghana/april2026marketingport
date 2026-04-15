"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CheckCircle, XCircle, Eye, Clock, AlertTriangle, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"
import { formatAmount } from "@/lib/format-currency"

interface EstimateForApproval {
  id: string
  estimate_number: string
  jcr_number: string
  client_name: string
  discount_percentage: number
  commission_rate: number
  total_amount: number
  status: string
  ho_marketing_approval_status?: string
  created_at: string
  created_by_name: string
  location_name: string
  approval_required_by: string
  approval_notes?: string
  pest_request?: {
    request_number: string
    service_type: string
  }
}

export default function EstimateApprovalsPage() {
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState<string | null>(null)
  const [estimates, setEstimates] = useState<EstimateForApproval[]>([])
  const [selectedEstimate, setSelectedEstimate] = useState<EstimateForApproval | null>(null)
  const [approvalNotes, setApprovalNotes] = useState("")
  const [showApprovalDialog, setShowApprovalDialog] = useState(false)
  const [approvalAction, setApprovalAction] = useState<'approve' | 'reject' | null>(null)
  const [canApprove, setCanApprove] = useState(false)
  const [viewOnly, setViewOnly] = useState(false)
  const { toast } = useToast()
  const { user } = useAuth()

  useEffect(() => {
    if (!user?.id) {
      return
    }
    loadEstimatesForApproval()
  }, [user?.id]) // Only depend on user.id, not role_name

  const loadEstimatesForApproval = async () => {
    if (!user?.id) {
      console.log("[Estimate Approvals] No user ID available yet")
      return
    }
    
    // Use role from user context, fallback to API call if needed
    const userRole = user?.role_name || "unknown"
    
    try {
      setLoading(true)
      const response = await fetch(`/api/estimates/approvals?userId=${user?.id}&userRole=${userRole}`)
      const result = await response.json()

      if (result.success) {
        setEstimates(result.data || [])
        setCanApprove(result.can_approve || false)
        setViewOnly(result.view_only || false)
      } else {
        console.error("Profile fetch failed:", result.error)
        throw new Error(result.error || "Failed to load estimates")
      }
    } catch (error) {
      console.error("Error loading estimates:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load estimates for approval",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const openApprovalDialog = (estimate: EstimateForApproval, action: 'approve' | 'reject') => {
    setSelectedEstimate(estimate)
    setApprovalAction(action)
    setApprovalNotes("")
    setShowApprovalDialog(true)
  }

  const handleApprovalSubmit = async () => {
    if (!selectedEstimate || !approvalAction) return

    setProcessing(selectedEstimate.id)
    try {
      const response = await fetch(`/api/estimates/approvals/${selectedEstimate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: approvalAction,
          notes: approvalNotes.trim(),
        }),
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Success",
          description: `Estimate ${approvalAction}d successfully`,
        })
        setShowApprovalDialog(false)
        await loadEstimatesForApproval()
      } else {
        throw new Error(result.error || "Failed to process approval")
      }
    } catch (error) {
      console.error("Error processing approval:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to process approval",
        variant: "destructive",
      })
    } finally {
      setProcessing(null)
    }
  }

  const resolveApprovalPhase = (estimate: EstimateForApproval) => {
    const approvalStatus = estimate.ho_marketing_approval_status?.toLowerCase()
    if (approvalStatus === "approved" || approvalStatus === "rejected" || approvalStatus === "not_required") {
      return approvalStatus
    }

    const normalizedStatus = estimate.status.toLowerCase()
    if (normalizedStatus === "pending_approval" || normalizedStatus === "awaiting_regional_hod_estimate_approval") {
      return "pending"
    }
    if (normalizedStatus === "approved" || normalizedStatus === "rejected") {
      return normalizedStatus
    }
    return approvalStatus || normalizedStatus || "pending"
  }

  const getStatusBadge = (estimate: EstimateForApproval) => {
    const phase = resolveApprovalPhase(estimate)

    switch (phase) {
      case "pending":
        return <Badge variant="secondary" className="bg-orange-100 text-orange-800">Pending Approval</Badge>
      case "approved":
        return <Badge variant="secondary" className="bg-green-100 text-green-800">Approved</Badge>
      case "rejected":
        return (
          <Badge variant="secondary" className="bg-red-100 text-red-800">
            Returned for Revision
          </Badge>
        )
      default:
        return <Badge variant="outline">{phase}</Badge>
    }
  }

  const pendingEstimates = estimates.filter((estimate) => resolveApprovalPhase(estimate) === "pending")
  const processedEstimates = estimates.filter((estimate) => ["approved", "rejected"].includes(resolveApprovalPhase(estimate)))

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading estimates for approval...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">Estimate Approvals</h1>
          {viewOnly && (
            <Badge variant="secondary" className="bg-blue-100 text-blue-800">
              <Eye className="h-3 w-3 mr-1" />
              View Only
            </Badge>
          )}
        </div>
        <p className="text-muted-foreground mt-1">
          {viewOnly 
            ? "View estimates requiring approval (approval restricted to Marketing Heads)"
            : "Review and approve estimates with discount or commission rates above 5%"}
        </p>
      </div>

      <Tabs defaultValue="pending" className="space-y-6">
        <TabsList>
          <TabsTrigger value="pending" className="relative">
            Pending Approval
            {pendingEstimates.length > 0 && (
              <Badge variant="destructive" className="ml-2 h-5 w-5 rounded-full p-0 text-xs flex items-center justify-center">
                {pendingEstimates.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="processed">
            Processed ({processedEstimates.length})
          </TabsTrigger>
        </TabsList>

        {processedEstimates.some((estimate) => resolveApprovalPhase(estimate) === "rejected") && (
          <p className="text-sm text-muted-foreground">
            Estimates labelled "Returned for Revision" have been pushed back to the drafter. They now appear in the drafter's draft list while you retain a record here.
          </p>
        )}

        <TabsContent value="pending">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-orange-500" />
                Pending Approval ({pendingEstimates.length})
              </CardTitle>
              <CardDescription>
                Estimates requiring approval for discount/commission rates above 5%
              </CardDescription>
            </CardHeader>
            <CardContent>
              {pendingEstimates.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No pending approvals</p>
                  <p>All estimates are either approved or don't require approval</p>
                </div>
              ) : (
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead>Estimate Details</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Discount</TableHead>
                        <TableHead>Commission</TableHead>
                        <TableHead>Total Amount</TableHead>
                        <TableHead>Submitted By</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingEstimates.map((estimate) => (
                        <TableRow key={estimate.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{estimate.estimate_number}</div>
                              {estimate.pest_request && (
                                <div className="text-sm text-muted-foreground">
                                  {estimate.pest_request.request_number} - {estimate.pest_request.service_type}
                                </div>
                              )}
                              <div className="text-sm text-muted-foreground">
                                JCR: {estimate.jcr_number}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">{estimate.client_name}</div>
                              <div className="text-sm text-muted-foreground">{estimate.location_name}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={estimate.discount_percentage > 10 ? "destructive" : "secondary"}
                              className={estimate.discount_percentage > 10 ? "bg-red-100 text-red-800" : ""}
                            >
                              {estimate.discount_percentage}%
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={estimate.commission_rate > 10 ? "destructive" : "secondary"}
                              className={estimate.commission_rate > 10 ? "bg-red-100 text-red-800" : ""}
                            >
                              {estimate.commission_rate}%
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">GHS {formatAmount(estimate.total_amount)}</div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="text-sm">{estimate.created_by_name}</div>
                              <div className="text-xs text-muted-foreground">
                                {new Date(estimate.created_at).toLocaleDateString()}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {/* View Estimate Button - Always visible */}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => window.open(`/dashboard/estimates/view/${estimate.id}`, '_blank')}
                                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                View
                              </Button>
                              
                              {canApprove ? (
                                <>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => openApprovalDialog(estimate, 'approve')}
                                    disabled={processing === estimate.id}
                                    className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                  >
                                    <CheckCircle className="h-4 w-4 mr-1" />
                                    Approve
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => openApprovalDialog(estimate, 'reject')}
                                    disabled={processing === estimate.id}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  >
                                    <XCircle className="h-4 w-4 mr-1" />
                                    Reject
                                  </Button>
                                </>
                              ) : (
                                <Badge variant="outline" className="text-muted-foreground">
                                  View Only
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="processed">
          <Card>
            <CardHeader>
              <CardTitle>Processed Approvals</CardTitle>
              <CardDescription>
                Estimates that have been approved or rejected
              </CardDescription>
            </CardHeader>
            <CardContent>
              {processedEstimates.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No processed estimates yet</p>
                </div>
              ) : (
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead>Estimate</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Discount/Commission</TableHead>
                        <TableHead>Total Amount</TableHead>
                        <TableHead>Decision Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {processedEstimates.map((estimate) => (
                        <TableRow key={estimate.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{estimate.estimate_number}</div>
                              <div className="text-sm text-muted-foreground">
                                JCR: {estimate.jcr_number}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{estimate.client_name}</TableCell>
                          <TableCell>{getStatusBadge(estimate)}</TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <div>Discount: {estimate.discount_percentage}%</div>
                              <div>Commission: {estimate.commission_rate}%</div>
                            </div>
                          </TableCell>
                          <TableCell>GHS {formatAmount(estimate.total_amount)}</TableCell>
                          <TableCell>
                            <div className="text-sm text-muted-foreground">
                              {new Date(estimate.created_at).toLocaleDateString()}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Approval Dialog */}
      <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {approvalAction === 'approve' ? 'Approve Estimate' : 'Reject Estimate'}
            </DialogTitle>
            <DialogDescription>
              {selectedEstimate && (
                <>
                  Estimate: {selectedEstimate.estimate_number} for {selectedEstimate.client_name}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {selectedEstimate && (
              <div className="p-3 bg-muted rounded-lg">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Discount:</span> 
                    <span className={`ml-1 font-medium ${selectedEstimate.discount_percentage > 10 ? 'text-red-600' : ''}`}>
                      {selectedEstimate.discount_percentage}%
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Commission:</span> 
                    <span className={`ml-1 font-medium ${selectedEstimate.commission_rate > 10 ? 'text-red-600' : ''}`}>
                      {selectedEstimate.commission_rate}%
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-muted-foreground">Total Amount:</span> 
                    <span className="ml-1 font-medium">GHS {formatAmount(selectedEstimate.total_amount)}</span>
                  </div>
                </div>
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="approval-notes">
                {approvalAction === 'approve' ? 'Approval' : 'Rejection'} Notes
              </Label>
              <Textarea
                id="approval-notes"
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                placeholder={`Enter notes for this ${approvalAction}...`}
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setShowApprovalDialog(false)}
                disabled={processing === selectedEstimate?.id}
              >
                Cancel
              </Button>
              <Button
                onClick={handleApprovalSubmit}
                disabled={processing === selectedEstimate?.id}
                className={approvalAction === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
              >
                {processing === selectedEstimate?.id ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    {approvalAction === 'approve' ? (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve Estimate
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject Estimate
                      </>
                    )}
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
