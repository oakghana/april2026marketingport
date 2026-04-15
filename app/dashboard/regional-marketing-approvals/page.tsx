'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { CheckCircle, XCircle, Eye, Loader2, AlertCircle } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { useToast } from '@/hooks/use-toast'

interface PendingEstimate {
  id: number
  estimate_number: string
  jcr_number: string | null
  client_name: string
  discount_rate: number
  commission_rate: number
  total_amount: number
  created_at: string
  created_by_name: string
  location_id: string
  approval_required_by: string
  regional_marketing_approval_status: string
}

interface ApprovalFormData {
  estimateId: number
  action: 'approve' | 'reject'
  adjustedDiscount?: number
  adjustedCommission?: number
  notes: string
}

export default function RegionalMarketingApprovalsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [estimates, setEstimates] = useState<PendingEstimate[]>([])
  const [selectedEstimate, setSelectedEstimate] = useState<PendingEstimate | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState<ApprovalFormData>({
    estimateId: 0,
    action: 'approve',
    notes: '',
  })
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (user) {
      fetchPendingEstimates()
    }
  }, [user])

  const fetchPendingEstimates = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Get user's role and location
      const { getSupabaseBrowserClient } = await import('@/lib/supabase/client')
      const { data: profile, error: profileError } = await getSupabaseBrowserClient()
        .from('user_profiles')
        .select('id, role_id, location_id')
        .eq('id', user?.id)
        .single()

      if (profileError || !profile) {
        throw new Error('Failed to load user profile')
      }

      const response = await fetch(
        `/api/regional-marketing-approvals?userId=${user?.id}&userRole=regional-marketing-head&userLocationId=${profile.location_id}`
      )
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to fetch pending estimates')
      }
      
      const data = await response.json()
      setEstimates(data.data || [])
    } catch (error: any) {
      console.error('Error fetching pending estimates:', error)
      setError(error.message || 'Failed to load pending estimates')
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to load pending estimates'
      })
    } finally {
      setLoading(false)
    }
  }

  const handleApproval = async () => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'You must be logged in'
      })
      return
    }

    try {
      setSubmitting(true)
      const response = await fetch(`/api/regional-marketing-approvals/${formData.estimateId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          action: formData.action,
          adjusted_discount_rate: formData.adjustedDiscount,
          adjusted_commission_rate: formData.adjustedCommission,
          notes: formData.notes,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to process approval')
      }

      toast({
        title: 'Success',
        description: formData.action === 'approve' 
          ? 'Estimate approved successfully' 
          : 'Estimate rejected and sent back to staff'
      })

      await fetchPendingEstimates()
      setSelectedEstimate(null)
      setFormData({ estimateId: 0, action: 'approve', notes: '' })
    } catch (error: any) {
      console.error('Error processing approval:', error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to process approval'
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleEstimateClick = (estimate: PendingEstimate) => {
    setSelectedEstimate(estimate)
    setFormData({
      estimateId: estimate.id,
      action: 'approve',
      adjustedDiscount: estimate.discount_rate,
      adjustedCommission: estimate.commission_rate,
      notes: '',
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Regional Estimate Approvals</h1>
        <p className="text-muted-foreground mt-2">
          Review and approve draft estimates from your regional marketing team members
        </p>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6 flex gap-4 items-start">
            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-900">{error}</p>
          </CardContent>
        </Card>
      )}

      {estimates.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4 opacity-50" />
            <p className="text-muted-foreground font-medium">No pending estimates</p>
            <p className="text-sm text-muted-foreground mt-1">
              All estimates have been reviewed and approved
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Pending Estimates</CardTitle>
            <CardDescription>{estimates.length} estimate(s) awaiting your approval</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Estimate</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Prepared By</TableHead>
                    <TableHead>Discount %</TableHead>
                    <TableHead>Commission %</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {estimates.map((estimate) => (
                    <TableRow key={estimate.id}>
                      <TableCell className="font-medium">{estimate.estimate_number}</TableCell>
                      <TableCell>{estimate.client_name}</TableCell>
                      <TableCell className="text-sm">{estimate.created_by_name}</TableCell>
                      <TableCell>
                        <Badge variant={estimate.discount_rate > 10 ? 'default' : 'outline'}>
                          {estimate.discount_rate}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={estimate.commission_rate > 10 ? 'default' : 'outline'}>
                          {estimate.commission_rate}%
                        </Badge>
                      </TableCell>
                      <TableCell>GHS {estimate.total_amount?.toLocaleString() || '0'}</TableCell>
                      <TableCell className="text-sm">
                        {new Date(estimate.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <Dialog open={selectedEstimate?.id === estimate.id}>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEstimateClick(estimate)}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              Review
                            </Button>
                          </DialogTrigger>
                          {selectedEstimate?.id === estimate.id && (
                            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>Review Estimate: {estimate.estimate_number}</DialogTitle>
                                <DialogDescription>
                                  Review and approve or reject this estimate. You can optionally adjust discount and commission rates.
                                </DialogDescription>
                              </DialogHeader>

                              <div className="space-y-6">
                                {/* Estimate Details */}
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <Label className="text-xs text-muted-foreground">Client Name</Label>
                                    <p className="font-medium">{estimate.client_name}</p>
                                  </div>
                                  <div>
                                    <Label className="text-xs text-muted-foreground">Total Amount</Label>
                                    <p className="font-medium">GHS {estimate.total_amount?.toLocaleString() || '0'}</p>
                                  </div>
                                  <div>
                                    <Label className="text-xs text-muted-foreground">Prepared By</Label>
                                    <p className="font-medium">{estimate.created_by_name}</p>
                                  </div>
                                  <div>
                                    <Label className="text-xs text-muted-foreground">Estimate #</Label>
                                    <p className="font-medium">{estimate.estimate_number}</p>
                                  </div>
                                </div>

                                {/* Editable Rates */}
                                <div className="space-y-4 border-t pt-4">
                                  <h3 className="font-semibold text-sm">Edit Rates (Optional)</h3>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label htmlFor="discount">Discount Rate (%)</Label>
                                      <Input
                                        id="discount"
                                        type="number"
                                        step="0.1"
                                        min="0"
                                        max="100"
                                        value={formData.adjustedDiscount ?? ''}
                                        onChange={(e) =>
                                          setFormData({
                                            ...formData,
                                            adjustedDiscount: parseFloat(e.target.value) || 0,
                                          })
                                        }
                                      />
                                      <p className="text-xs text-muted-foreground mt-1">
                                        Current: {estimate.discount_rate}%
                                      </p>
                                    </div>
                                    <div>
                                      <Label htmlFor="commission">Commission Rate (%)</Label>
                                      <Input
                                        id="commission"
                                        type="number"
                                        step="0.1"
                                        min="0"
                                        max="100"
                                        value={formData.adjustedCommission ?? ''}
                                        onChange={(e) =>
                                          setFormData({
                                            ...formData,
                                            adjustedCommission: parseFloat(e.target.value) || 0,
                                          })
                                        }
                                      />
                                      <p className="text-xs text-muted-foreground mt-1">
                                        Current: {estimate.commission_rate}%
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                {/* Notes */}
                                <div className="space-y-2 border-t pt-4">
                                  <Label htmlFor="notes">
                                    {formData.action === 'approve' ? 'Approval Notes' : 'Rejection Reason'}
                                  </Label>
                                  <Textarea
                                    id="notes"
                                    placeholder={
                                      formData.action === 'approve'
                                        ? 'Add any comments about the approval (optional)...'
                                        : 'Explain why this estimate is being rejected...'
                                    }
                                    value={formData.notes}
                                    onChange={(e) =>
                                      setFormData({ ...formData, notes: e.target.value })
                                    }
                                    rows={3}
                                  />
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-3 justify-end border-t pt-4">
                                  <div className="flex gap-2">
                                    <Button
                                      variant={formData.action === 'approve' ? 'default' : 'outline'}
                                      onClick={() => setFormData({ ...formData, action: 'approve' })}
                                      disabled={submitting}
                                    >
                                      <CheckCircle className="h-4 w-4 mr-2" />
                                      Approve
                                    </Button>
                                    <Button
                                      variant={formData.action === 'reject' ? 'destructive' : 'outline'}
                                      onClick={() => setFormData({ ...formData, action: 'reject' })}
                                      disabled={submitting}
                                    >
                                      <XCircle className="h-4 w-4 mr-2" />
                                      Reject
                                    </Button>
                                  </div>
                                  <Button
                                    onClick={handleApproval}
                                    disabled={submitting || (formData.action === 'reject' && !formData.notes.trim())}
                                    className="min-w-[140px]"
                                  >
                                    {submitting ? (
                                      <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Processing...
                                      </>
                                    ) : (
                                      'Submit Decision'
                                    )}
                                  </Button>
                                </div>
                              </div>
                            </DialogContent>
                          )}
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
