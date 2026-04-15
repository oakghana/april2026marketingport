"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Check, X, Clock, DollarSign, Percent, AlertTriangle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface DiscountApproval {
  id: string
  jcr_number: string
  pest_request_id: string
  client_name: string
  business_name: string
  service_type: string
  total_cost: number
  discount_percentage: number
  commission_rate: number
  created_at: string
  regional_hod_estimate_comments: string
  location_name: string
  pest_request: {
    request_number: string
    location_name: string
  }
}

interface ApprovalDialogProps {
  approval: DiscountApproval | null
  isOpen: boolean
  onClose: () => void
  action: 'approve' | 'reject' | null
  onConfirm: (comments: string, approvedDiscount?: number, approvedCommission?: number) => void
}

function ApprovalDialog({ approval, isOpen, onClose, action, onConfirm }: ApprovalDialogProps) {
  const [comments, setComments] = useState("")
  const [approvedDiscount, setApprovedDiscount] = useState(0)
  const [approvedCommission, setApprovedCommission] = useState(0)

  useEffect(() => {
    if (approval) {
      setApprovedDiscount(approval.discount_percentage)
      setApprovedCommission(approval.commission_rate)
    }
  }, [approval])

  const handleSubmit = () => {
    onConfirm(comments, approvedDiscount, approvedCommission)
    setComments("")
  }

  if (!approval) return null

  const totalRate = approvedDiscount + approvedCommission

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {action === 'approve' ? 'Approve Discount/Commission Rates' : 'Reject Discount Request'}
          </DialogTitle>
          <DialogDescription>
            JCR: {approval.jcr_number} - {approval.business_name || approval.client_name}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm bg-muted/50 p-4 rounded">
            <div>
              <Label className="font-medium">Requested Discount:</Label>
              <p className="text-red-600 font-bold">{approval.discount_percentage}%</p>
            </div>
            <div>
              <Label className="font-medium">Requested Commission:</Label>
              <p className="text-red-600 font-bold">{approval.commission_rate}%</p>
            </div>
            <div>
              <Label className="font-medium">Combined Rate:</Label>
              <p className="text-red-600 font-bold">{(approval.discount_percentage + approval.commission_rate)}%</p>
            </div>
            <div>
              <Label className="font-medium">Total Amount:</Label>
              <p className="font-bold">GHS {approval.total_cost.toLocaleString()}</p>
            </div>
          </div>

          {approval.regional_hod_estimate_comments && (
            <div className="p-4 bg-blue-50 rounded">
              <Label className="font-medium">Regional HOD Comments:</Label>
              <p className="text-sm mt-1">{approval.regional_hod_estimate_comments}</p>
            </div>
          )}

          {action === 'approve' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="approvedDiscount">Approved Discount (%)</Label>
                  <Input
                    id="approvedDiscount"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={approvedDiscount}
                    onChange={(e) => setApprovedDiscount(Number.parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <Label htmlFor="approvedCommission">Approved Commission (%)</Label>
                  <Input
                    id="approvedCommission"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={approvedCommission}
                    onChange={(e) => setApprovedCommission(Number.parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="p-3 bg-green-50 rounded">
                <Label className="font-medium">New Combined Rate: </Label>
                <span className="text-green-600 font-bold text-lg">{totalRate}%</span>
                {totalRate <= 5 && <span className="text-green-600 ml-2">✓ Within normal range</span>}
              </div>
            </>
          )}

          <div>
            <Label className="text-sm font-medium">
              {action === 'approve' ? 'Director Comments' : 'Rejection Reason'}
            </Label>
            <Textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder={
                action === 'approve' 
                  ? 'Comments on the approved rates...' 
                  : 'Please specify why this discount request is rejected...'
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
            variant={action === 'reject' ? 'destructive' : 'default'}
            disabled={!comments.trim()}
          >
            {action === 'approve' ? 'Approve Rates' : 'Reject Request'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function DirectorDiscountApprovalsPage() {
  const [approvals, setApprovals] = useState<DiscountApproval[]>([])
  const [approvedList, setApprovedList] = useState<DiscountApproval[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedApproval, setSelectedApproval] = useState<DiscountApproval | null>(null)
  const [dialogAction, setDialogAction] = useState<'approve' | 'reject' | null>(null)
  const [showDialog, setShowDialog] = useState(false)
  const { toast } = useToast()

  const fetchApprovals = async () => {
    try {
      const [pendingResponse, approvedResponse] = await Promise.all([
        fetch('/api/director-approvals/pending-discount-approvals'),
        fetch('/api/director-approvals/approved-discount-approvals')
      ])
      
      if (!pendingResponse.ok || !approvedResponse.ok) {
        throw new Error('Failed to fetch approvals')
      }
      
      const [pendingData, approvedData] = await Promise.all([
        pendingResponse.json(),
        approvedResponse.json()
      ])
      
      setApprovals(pendingData)
      setApprovedList(approvedData)
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load approvals"
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchApprovals()
  }, [])

  const handleApproval = async (
    action: 'approve' | 'reject',
    comments: string,
    approvedDiscount?: number,
    approvedCommission?: number
  ) => {
    if (!selectedApproval) return

    try {
      const response = await fetch(`/api/director-approvals/approve-discount/${selectedApproval.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          action, 
          comments,
          approved_discount_percentage: approvedDiscount,
          approved_commission_rate: approvedCommission
        }),
      })

      if (!response.ok) throw new Error('Failed to process approval')

      const result = await response.json()
      toast({
        title: "Success",
        description: result.message
      })

      setShowDialog(false)
      setSelectedApproval(null)
      setDialogAction(null)
      fetchApprovals()
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to process approval"
      })
    }
  }

  const openApprovalDialog = (approval: DiscountApproval, action: 'approve' | 'reject') => {
    setSelectedApproval(approval)
    setDialogAction(action)
    setShowDialog(true)
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    )
  }

  const ApprovalCard = ({ approval, showActions = true }: { approval: DiscountApproval, showActions?: boolean }) => {
    const totalRate = approval.discount_percentage + approval.commission_rate
    
    return (
      <Card key={approval.id}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">
              {approval.business_name || approval.client_name}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="outline">
                JCR: {approval.jcr_number}
              </Badge>
              <Badge variant="destructive">
                {totalRate}% Combined Rate
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Request Number</p>
              <p className="font-medium">{approval.pest_request.request_number}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Location</p>
              <p className="font-medium">{approval.location_name || approval.pest_request.location_name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Requested Rates</p>
              <p className="font-medium text-red-600">
                {approval.discount_percentage}% + {approval.commission_rate}% = {totalRate}%
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Amount</p>
              <p className="font-medium text-lg">GHS {approval.total_cost.toLocaleString()}</p>
            </div>
          </div>

          {approval.regional_hod_estimate_comments && (
            <div className="p-3 bg-blue-50 rounded text-sm">
              <p className="font-medium text-blue-900">Regional HOD Comments:</p>
              <p className="text-blue-800">{approval.regional_hod_estimate_comments}</p>
            </div>
          )}

          {showActions && (
            <div className="flex items-center justify-between pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                Submitted: {new Date(approval.created_at).toLocaleDateString()}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openApprovalDialog(approval, 'reject')}
                >
                  <X className="h-4 w-4 mr-1" />
                  Reject
                </Button>
                <Button
                  size="sm"
                  onClick={() => openApprovalDialog(approval, 'approve')}
                >
                  <Check className="h-4 w-4 mr-1" />
                  Approve Rates
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">Director - Regional Discount Approvals</h1>
        <p className="text-muted-foreground">
          Approve discount and commission rates exceeding 10% for regional estimates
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
            <div className="text-2xl font-bold">{approvals.length}</div>
            <p className="text-xs text-muted-foreground">
              Discount requests pending
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              GHS {approvals.reduce((sum, approval) => sum + approval.total_cost, 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Combined estimate value
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Rate Requested</CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {approvals.length > 0 
                ? ((approvals.reduce((sum, approval) => sum + approval.discount_percentage + approval.commission_rate, 0) / approvals.length).toFixed(1))
                : "0.0"
              }%
            </div>
            <p className="text-xs text-muted-foreground">
              Avg combined rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Highest Rate</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {approvals.length > 0 
                ? Math.max(...approvals.map(approval => approval.discount_percentage + approval.commission_rate)).toFixed(1)
                : "0.0"
              }%
            </div>
            <p className="text-xs text-muted-foreground">
              Highest requested rate
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for Pending and Approved */}
      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">
            Pending Approvals ({approvals.length})
          </TabsTrigger>
          <TabsTrigger value="approved">
            Approved ({approvedList.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          {approvals.length === 0 ? (
            <Card>
              <CardContent className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">No discount requests pending approval</p>
              </CardContent>
            </Card>
          ) : (
            approvals.map((approval) => (
              <ApprovalCard key={approval.id} approval={approval} />
            ))
          )}
        </TabsContent>

        <TabsContent value="approved" className="space-y-4">
          {approvedList.length === 0 ? (
            <Card>
              <CardContent className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">No approved discount requests</p>
              </CardContent>
            </Card>
          ) : (
            approvedList.map((approval) => (
              <ApprovalCard key={approval.id} approval={approval} showActions={false} />
            ))
          )}
        </TabsContent>
      </Tabs>

      <ApprovalDialog
        approval={selectedApproval}
        isOpen={showDialog}
        onClose={() => {
          setShowDialog(false)
          setSelectedApproval(null)
          setDialogAction(null)
        }}
        action={dialogAction}
        onConfirm={handleApproval}
      />
    </div>
  )
}
