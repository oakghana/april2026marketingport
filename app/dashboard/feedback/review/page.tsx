"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { 
  MessageSquare, 
  Star, 
  Clock, 
  CheckCircle2, 
  Archive, 
  Eye,
  Loader2,
  ShieldCheck,
  User,
  Mail,
  Calendar
} from "lucide-react"

interface Feedback {
  id: string
  submitter_name: string
  submitter_email: string
  submitter_type: string
  feedback_type: string
  rating?: number
  subject: string
  message: string
  status: string
  is_anonymous: boolean
  reviewed_by?: string
  reviewed_at?: string
  response_notes?: string
  created_at: string
  reviewer?: { full_name: string }
}

export default function FeedbackReviewPage() {
  const { toast } = useToast()
  
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<Feedback[]>([])
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [statusFilter, setStatusFilter] = useState("all")
  const [responseNotes, setResponseNotes] = useState("")
  const [newStatus, setNewStatus] = useState("")

  useEffect(() => {
    fetchFeedback()
  }, [statusFilter])

  const fetchFeedback = async () => {
    try {
      setLoading(true)
      const url = statusFilter === "all" 
        ? "/api/feedback"
        : `/api/feedback?status=${statusFilter}`
      
      const response = await fetch(url)
      const data = await response.json()

      if (data.success) {
        setFeedback(data.feedback || [])
      } else {
        toast({
          title: "Error",
          description: "Failed to load feedback",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error fetching feedback:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleViewDetails = (fb: Feedback) => {
    setSelectedFeedback(fb)
    setNewStatus(fb.status)
    setResponseNotes(fb.response_notes || "")
    setDialogOpen(true)
  }

  const handleUpdateStatus = async () => {
    if (!selectedFeedback) return

    setUpdating(true)
    try {
      const response = await fetch(`/api/feedback/${selectedFeedback.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          response_notes: responseNotes,
        }),
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: "Updated",
          description: "Feedback status updated successfully",
        })
        setDialogOpen(false)
        fetchFeedback()
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to update feedback",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error updating feedback:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setUpdating(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: any; icon: any }> = {
      pending: { variant: "secondary", icon: Clock },
      under_review: { variant: "default", icon: Eye },
      resolved: { variant: "success", icon: CheckCircle2 },
      archived: { variant: "outline", icon: Archive },
    }

    const config = variants[status] || variants.pending
    const Icon = config.icon

    return (
      <Badge variant={config.variant as any} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {status.replace("_", " ").replace(/\b\w/g, l => l.toUpperCase())}
      </Badge>
    )
  }

  const getTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      compliment: "bg-green-100 text-green-800",
      complaint: "bg-red-100 text-red-800",
      suggestion: "bg-blue-100 text-blue-800",
      service_quality: "bg-purple-100 text-purple-800",
      product_quality: "bg-indigo-100 text-indigo-800",
      staff_behavior: "bg-yellow-100 text-yellow-800",
      response_time: "bg-orange-100 text-orange-800",
      pricing: "bg-pink-100 text-pink-800",
      other: "bg-gray-100 text-gray-800",
    }

    return (
      <Badge variant="outline" className={colors[type] || colors.other}>
        {type.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}
      </Badge>
    )
  }

  const stats = {
    total: feedback.length,
    pending: feedback.filter(f => f.status === "pending").length,
    underReview: feedback.filter(f => f.status === "under_review").length,
    resolved: feedback.filter(f => f.status === "resolved").length,
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Customer Feedback Review</h1>
        <p className="text-muted-foreground">
          Review and manage customer and staff feedback submissions
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Feedback
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending Review
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.pending}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Under Review
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.underReview}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Resolved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.resolved}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-6">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="under_review">Under Review</TabsTrigger>
          <TabsTrigger value="resolved">Resolved</TabsTrigger>
          <TabsTrigger value="archived">Archived</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Feedback List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : feedback.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No feedback found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {feedback.map((fb) => (
            <Card key={fb.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {getStatusBadge(fb.status)}
                      {getTypeBadge(fb.feedback_type)}
                      {fb.is_anonymous && (
                        <Badge variant="outline" className="bg-gray-100">
                          <ShieldCheck className="h-3 w-3 mr-1" />
                          Anonymous
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-lg">{fb.subject}</CardTitle>
                    <CardDescription className="mt-2">
                      <div className="flex flex-wrap items-center gap-4 text-sm">
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {fb.is_anonymous ? "Anonymous" : fb.submitter_name}
                        </span>
                        {!fb.is_anonymous && fb.submitter_email && (
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {fb.submitter_email}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(fb.created_at).toLocaleDateString()}
                        </span>
                        {fb.rating && (
                          <span className="flex items-center gap-1">
                            {"⭐".repeat(fb.rating)}
                          </span>
                        )}
                      </div>
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewDetails(fb)}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    Review
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {fb.message}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Details Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Feedback Details</DialogTitle>
            <DialogDescription>
              Review and update the status of this feedback
            </DialogDescription>
          </DialogHeader>

          {selectedFeedback && (
            <div className="space-y-4">
              {/* Confidential Notice */}
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-yellow-900">
                      Confidential Information
                    </p>
                    <p className="text-xs text-yellow-700">
                      This feedback is confidential. Handle with care and respect the submitter's privacy.
                    </p>
                  </div>
                </div>
              </div>

              {/* Feedback Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Status</Label>
                  <div className="mt-1">{getStatusBadge(selectedFeedback.status)}</div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Type</Label>
                  <div className="mt-1">{getTypeBadge(selectedFeedback.feedback_type)}</div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Submitted By</Label>
                  <p className="text-sm mt-1">
                    {selectedFeedback.is_anonymous ? "Anonymous" : selectedFeedback.submitter_name}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Submitter Type</Label>
                  <p className="text-sm mt-1 capitalize">
                    {selectedFeedback.submitter_type.replace("_", " ")}
                  </p>
                </div>
                {!selectedFeedback.is_anonymous && selectedFeedback.submitter_email && (
                  <div className="col-span-2">
                    <Label className="text-xs text-muted-foreground">Email</Label>
                    <p className="text-sm mt-1">{selectedFeedback.submitter_email}</p>
                  </div>
                )}
                {selectedFeedback.rating && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Rating</Label>
                    <div className="mt-1 flex items-center gap-1">
                      {[...Array(selectedFeedback.rating)].map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      ))}
                      <span className="text-sm ml-1">({selectedFeedback.rating}/5)</span>
                    </div>
                  </div>
                )}
                <div>
                  <Label className="text-xs text-muted-foreground">Submitted</Label>
                  <p className="text-sm mt-1">
                    {new Date(selectedFeedback.created_at).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Subject */}
              <div>
                <Label className="text-xs text-muted-foreground">Subject</Label>
                <p className="text-sm font-semibold mt-1">{selectedFeedback.subject}</p>
              </div>

              {/* Message */}
              <div>
                <Label className="text-xs text-muted-foreground">Message</Label>
                <div className="mt-1 p-3 bg-gray-50 rounded-lg border">
                  <p className="text-sm whitespace-pre-wrap">{selectedFeedback.message}</p>
                </div>
              </div>

              {/* Update Status */}
              <div className="space-y-4 pt-4 border-t">
                <div className="space-y-2">
                  <Label htmlFor="status">Update Status</Label>
                  <Select value={newStatus} onValueChange={setNewStatus}>
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="under_review">Under Review</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Internal Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    value={responseNotes}
                    onChange={(e) => setResponseNotes(e.target.value)}
                    placeholder="Add any internal notes about this feedback..."
                    className="min-h-[100px]"
                  />
                </div>

                {selectedFeedback.reviewer && selectedFeedback.reviewed_at && (
                  <div className="text-xs text-muted-foreground">
                    Last reviewed by {selectedFeedback.reviewer.full_name} on{" "}
                    {new Date(selectedFeedback.reviewed_at).toLocaleString()}
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={updating}>
              Close
            </Button>
            <Button onClick={handleUpdateStatus} disabled={updating}>
              {updating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Status"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
