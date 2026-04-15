"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Check, X, Clock, AlertTriangle, DollarSign, Percent } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface EstimateApproval {
  id: string
  jcr_number: string
  pest_request_id: string
  client_name: string
  business_name: string
  service_type: string
  total_cost: number
  discount_percentage: number
  commission_rate: number
  requires_discount_approval: boolean
  created_at: string
  chemicals_used: any[]
  pest_request: {
    request_number: string
    location_name: string
  }
}

interface ApprovalDialogProps {
  estimate: EstimateApproval | null
  isOpen: boolean
  onClose: () => void
  action: "approve" | "reject" | "request_director_approval" | null
  onConfirm: (comments: string, adjustedDiscount?: number, adjustedCommission?: number) => void
}

function ApprovalDialog({ estimate, isOpen, onClose, action, onConfirm }: ApprovalDialogProps) {
  const [comments, setComments] = useState("")
  const [adjustedDiscount, setAdjustedDiscount] = useState(0)
  const [adjustedCommission, setAdjustedCommission] = useState(0)

  useEffect(() => {
    if (estimate) {
      setAdjustedDiscount(estimate.discount_percentage)
      setAdjustedCommission(estimate.commission_rate)
    }
  }, [estimate])

  const handleSubmit = () => {
    onConfirm(comments, adjustedDiscount, adjustedCommission)
    setComments("")
  }

  if (!estimate) return null

  const totalDiscountCommission = adjustedDiscount + adjustedCommission
  const requiresDirectorApproval = totalDiscountCommission > 10

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {action === "approve" && "Approve Estimate"}
            {action === "reject" && "Reject Estimate"}
            {action === "request_director_approval" && "Request Director Approval"}
          </DialogTitle>
          <DialogDescription>
            JCR: {estimate.jcr_number} - {estimate.business_name || estimate.client_name}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <Label className="font-medium">Original Discount:</Label>
              <p>{estimate.discount_percentage}%</p>
            </div>
            <div>
              <Label className="font-medium">Original Commission:</Label>
              <p>{estimate.commission_rate}%</p>
            </div>
            <div>
              <Label className="font-medium">Total Amount:</Label>
              <p className="font-medium">GHS {estimate.total_cost.toLocaleString()}</p>
            </div>
            <div>
              <Label className="font-medium">Combined Rate:</Label>
              <p className={`font-medium ${totalDiscountCommission > 10 ? "text-amber-600" : "text-green-600"}`}>
                {totalDiscountCommission}%
              </p>
            </div>
          </div>

          {action !== "reject" && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="adjustedDiscount">Adjusted Discount (%)</Label>
                  <Input
                    id="adjustedDiscount"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={adjustedDiscount}
                    onChange={(e) => setAdjustedDiscount(Number.parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <Label htmlFor="adjustedCommission">Adjusted Commission (%)</Label>
                  <Input
                    id="adjustedCommission"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={adjustedCommission}
                    onChange={(e) => setAdjustedCommission(Number.parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>

              {requiresDirectorApproval && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    Combined discount and commission ({totalDiscountCommission}%) exceeds 5%. Director approval will be
                    required.
                  </AlertDescription>
                </Alert>
              )}
            </>
          )}

          <div>
            <Label className="text-sm font-medium">
              {action === "approve"
                ? "Approval Comments"
                : action === "reject"
                  ? "Rejection Reason"
                  : "Comments for Director"}
            </Label>
            <Textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder={
                action === "approve"
                  ? "Any additional instructions..."
                  : action === "reject"
                    ? "Please specify why this estimate is rejected..."
                    : "Explain why director approval is needed..."
              }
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
            variant={action === "reject" ? "destructive" : "default"}
            disabled={!comments.trim()}
          >
            {action === "approve" && (requiresDirectorApproval ? "Request Director Approval" : "Approve")}
            {action === "reject" && "Reject"}
            {action === "request_director_approval" && "Send to Director"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function RegionalHODEstimateApprovalsPage() {
  const [estimates, setEstimates] = useState<EstimateApproval[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedEstimate, setSelectedEstimate] = useState<EstimateApproval | null>(null)
  const [dialogAction, setDialogAction] = useState<"approve" | "reject" | "request_director_approval" | null>(null)
  const [showDialog, setShowDialog] = useState(false)
  const { toast } = useToast()

  const fetchEstimates = async () => {
    try {
      const response = await fetch("/api/regional-hod/pending-estimate-approvals")
      if (!response.ok) throw new Error("Failed to fetch estimates")
      const data = await response.json()
      setEstimates(data)
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load estimates",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEstimates()
  }, [])

  const handleApproval = async (
    action: "approve" | "reject" | "request_director_approval",
    comments: string,
    adjustedDiscount?: number,
    adjustedCommission?: number,
  ) => {
    if (!selectedEstimate) return

    try {
      const response = await fetch(`/api/regional-hod/approve-estimate/${selectedEstimate.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          comments,
          adjusted_discount_percentage: adjustedDiscount,
          adjusted_commission_rate: adjustedCommission,
        }),
      })

      if (!response.ok) throw new Error("Failed to process approval")

      const result = await response.json()
      toast({
        title: "Success",
        description: result.message,
      })

      setShowDialog(false)
      setSelectedEstimate(null)
      setDialogAction(null)
      fetchEstimates()
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to process approval",
      })
    }
  }

  const openApprovalDialog = (
    estimate: EstimateApproval,
    action: "approve" | "reject" | "request_director_approval",
  ) => {
    setSelectedEstimate(estimate)
    setDialogAction(action)
    setShowDialog(true)
  }

  const getEstimateStatus = (estimate: EstimateApproval) => {
    const totalRate = estimate.discount_percentage + estimate.commission_rate
    if (totalRate > 10) {
      return { label: "Requires Director Approval", variant: "destructive" as const }
    }
    return { label: "Within Normal Range", variant: "default" as const }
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
        <h1 className="text-2xl font-bold mb-2">Regional HOD - Estimate Approvals</h1>
        <p className="text-muted-foreground">
          Review and approve estimates with combined discount + commission rates exceeding 10% from regional marketing
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{estimates.length}</div>
            <p className="text-xs text-muted-foreground">Estimates awaiting approval</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              GHS {estimates.reduce((sum, est) => sum + est.total_cost, 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Combined estimate value</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Need Director Approval</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {estimates.filter((est) => est.discount_percentage + est.commission_rate > 10).length}
            </div>
            <p className="text-xs text-muted-foreground">Discount/commission {">"} 10%</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Rate</CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {estimates.length > 0
                ? (
                    estimates.reduce((sum, est) => sum + est.discount_percentage + est.commission_rate, 0) /
                    estimates.length
                  ).toFixed(1)
                : "0.0"}
              %
            </div>
            <p className="text-xs text-muted-foreground">Avg discount + commission</p>
          </CardContent>
        </Card>
      </div>

      {/* Estimates List */}
      <div className="space-y-4">
        {estimates.length === 0 ? (
          <Card>
            <CardContent className="flex items-center justify-center py-8">
              <p className="text-muted-foreground">No estimates pending approval</p>
            </CardContent>
          </Card>
        ) : (
          estimates.map((estimate) => {
            const status = getEstimateStatus(estimate)
            const totalRate = estimate.discount_percentage + estimate.commission_rate

            return (
              <Card key={estimate.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{estimate.business_name || estimate.client_name}</CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">JCR: {estimate.jcr_number}</Badge>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Request Number</p>
                      <p className="font-medium">{estimate.pest_request.request_number}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Service Type</p>
                      <p className="font-medium">{estimate.service_type}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Discount</p>
                      <p className="font-medium text-green-600">{estimate.discount_percentage}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Commission</p>
                      <p className="font-medium text-blue-600">{estimate.commission_rate}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total Amount</p>
                      <p className="font-medium text-lg">GHS {estimate.total_cost.toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Combined Rate</p>
                      <p className={`font-medium ${totalRate > 10 ? "text-amber-600" : "text-green-600"}`}>
                        {totalRate}% {totalRate > 10 && "(Requires Director Approval)"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">JCR Items</p>
                      <p className="font-medium">{estimate.chemicals_used?.length || 0} items</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t">
                    <p className="text-sm text-muted-foreground">
                      Created: {new Date(estimate.created_at).toLocaleDateString()}
                    </p>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openApprovalDialog(estimate, "reject")}>
                        <X className="h-4 w-4 mr-1" />
                        Reject
                      </Button>
                      <Button size="sm" onClick={() => openApprovalDialog(estimate, "approve")}>
                        <Check className="h-4 w-4 mr-1" />
                        {totalRate > 10 ? "Send to Director" : "Approve"}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      <ApprovalDialog
        estimate={selectedEstimate}
        isOpen={showDialog}
        onClose={() => {
          setShowDialog(false)
          setSelectedEstimate(null)
          setDialogAction(null)
        }}
        action={dialogAction}
        onConfirm={handleApproval}
      />
    </div>
  )
}
