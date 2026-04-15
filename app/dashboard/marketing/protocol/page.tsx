"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar, Loader2, Plus, Eye, FileText } from "lucide-react"
import { format } from "date-fns"

interface ProtocolRequest {
  id: string
  requester_name: string
  requester_email: string
  requester_phone: string
  request_type: string
  event_name: string
  event_date: string
  event_time: string
  event_location: string
  number_of_guests: number
  vip_guests: string
  special_requirements: string
  budget_estimate: number
  status: string
  created_at: string
  approved_by: string | null
  approval_date: string | null
  approval_notes: string | null
}

export default function ProtocolServicePage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [requests, setRequests] = useState<ProtocolRequest[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<ProtocolRequest | null>(null)
  const [formData, setFormData] = useState({
    request_type: "event",
    event_name: "",
    event_date: "",
    event_time: "",
    event_location: "",
    number_of_guests: 0,
    vip_guests: "",
    special_requirements: "",
    budget_estimate: 0,
  })

  useEffect(() => {
    if (user) {
      loadRequests()
    }
  }, [user])

  const loadRequests = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/marketing/protocol")
      if (!response.ok) {
        throw new Error("Failed to load protocol requests")
      }
      const data = await response.json()
      setRequests(data.requests || [])
    } catch (error) {
      console.error("[Protocol] Error loading requests:", error)
      toast({
        title: "Error",
        description: "Failed to load protocol requests",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.event_name || !formData.event_date || !formData.event_location) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)

      const response = await fetch("/api/marketing/protocol", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          requester_id: user?.id,
          requester_name: user?.full_name,
          requester_email: user?.email,
          requester_phone: user?.phone,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to submit protocol request")
      }

      toast({
        title: "Success",
        description: "Protocol service request submitted successfully",
      })

      setDialogOpen(false)
      setFormData({
        request_type: "event",
        event_name: "",
        event_date: "",
        event_time: "",
        event_location: "",
        number_of_guests: 0,
        vip_guests: "",
        special_requirements: "",
        budget_estimate: 0,
      })
      loadRequests()
    } catch (error) {
      console.error("[Protocol] Error submitting request:", error)
      toast({
        title: "Error",
        description: "Failed to submit protocol request",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      pending: { variant: "secondary", label: "Pending" },
      approved: { variant: "default", label: "Approved" },
      rejected: { variant: "destructive", label: "Rejected" },
      completed: { variant: "outline", label: "Completed" },
    }
    const statusInfo = statusMap[status] || { variant: "secondary", label: status }
    return (
      <Badge variant={statusInfo.variant} className="capitalize">
        {statusInfo.label}
      </Badge>
    )
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-GH", {
      style: "currency",
      currency: "GHS",
    }).format(amount)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Protocol Service Requests</h1>
          <p className="text-muted-foreground">Request protocol services for management events and VIP functions</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Request
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>My Protocol Requests</CardTitle>
          <CardDescription>View and manage your protocol service requests</CardDescription>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No protocol requests yet</p>
              <Button onClick={() => setDialogOpen(true)} variant="outline" className="mt-4">
                Create Your First Request
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Event Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Guests</TableHead>
                  <TableHead>Budget</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell className="font-medium">{request.event_name}</TableCell>
                    <TableCell className="capitalize">{request.request_type}</TableCell>
                    <TableCell>
                      {request.event_date ? format(new Date(request.event_date), "MMM d, yyyy") : "N/A"}
                    </TableCell>
                    <TableCell>{request.event_location}</TableCell>
                    <TableCell>{request.number_of_guests || 0}</TableCell>
                    <TableCell>{formatCurrency(request.budget_estimate || 0)}</TableCell>
                    <TableCell>{getStatusBadge(request.status)}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedRequest(request)
                          setViewDialogOpen(true)
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* New Request Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Protocol Service Request</DialogTitle>
            <DialogDescription>
              Submit a request for protocol services for management events, VIP functions, or special occasions
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="request_type">Request Type *</Label>
                <Select
                  value={formData.request_type}
                  onValueChange={(value) => setFormData({ ...formData, request_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="event">Corporate Event</SelectItem>
                    <SelectItem value="meeting">Executive Meeting</SelectItem>
                    <SelectItem value="vip">VIP Function</SelectItem>
                    <SelectItem value="ceremony">Official Ceremony</SelectItem>
                    <SelectItem value="reception">Reception</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="event_name">Event Name *</Label>
                <Input
                  id="event_name"
                  value={formData.event_name}
                  onChange={(e) => setFormData({ ...formData, event_name: e.target.value })}
                  placeholder="Board Meeting, Annual Dinner, etc."
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="event_date">Event Date *</Label>
                <Input
                  id="event_date"
                  type="date"
                  value={formData.event_date}
                  onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="event_time">Event Time</Label>
                <Input
                  id="event_time"
                  type="time"
                  value={formData.event_time}
                  onChange={(e) => setFormData({ ...formData, event_time: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="event_location">Event Location *</Label>
              <Input
                id="event_location"
                value={formData.event_location}
                onChange={(e) => setFormData({ ...formData, event_location: e.target.value })}
                placeholder="Venue address or location"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="number_of_guests">Number of Guests</Label>
                <Input
                  id="number_of_guests"
                  type="number"
                  min="0"
                  value={formData.number_of_guests}
                  onChange={(e) => setFormData({ ...formData, number_of_guests: parseInt(e.target.value) || 0 })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="budget_estimate">Budget Estimate (GHS)</Label>
                <Input
                  id="budget_estimate"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.budget_estimate}
                  onChange={(e) => setFormData({ ...formData, budget_estimate: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="vip_guests">VIP Guests / Special Attendees</Label>
              <Textarea
                id="vip_guests"
                value={formData.vip_guests}
                onChange={(e) => setFormData({ ...formData, vip_guests: e.target.value })}
                placeholder="List any VIP guests or special attendees"
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="special_requirements">Special Requirements</Label>
              <Textarea
                id="special_requirements"
                value={formData.special_requirements}
                onChange={(e) => setFormData({ ...formData, special_requirements: e.target.value })}
                placeholder="Catering, transportation, accommodation, security, etc."
                rows={3}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Request"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Request Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Protocol Request Details</DialogTitle>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Event Name</Label>
                  <p className="font-medium">{selectedRequest.event_name}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Request Type</Label>
                  <p className="font-medium capitalize">{selectedRequest.request_type}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Event Date</Label>
                  <p className="font-medium">
                    {selectedRequest.event_date ? format(new Date(selectedRequest.event_date), "PPP") : "N/A"}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Event Time</Label>
                  <p className="font-medium">{selectedRequest.event_time || "N/A"}</p>
                </div>
              </div>

              <div>
                <Label className="text-muted-foreground">Location</Label>
                <p className="font-medium">{selectedRequest.event_location}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Number of Guests</Label>
                  <p className="font-medium">{selectedRequest.number_of_guests || 0}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Budget Estimate</Label>
                  <p className="font-medium">{formatCurrency(selectedRequest.budget_estimate || 0)}</p>
                </div>
              </div>

              {selectedRequest.vip_guests && (
                <div>
                  <Label className="text-muted-foreground">VIP Guests</Label>
                  <p className="font-medium whitespace-pre-wrap">{selectedRequest.vip_guests}</p>
                </div>
              )}

              {selectedRequest.special_requirements && (
                <div>
                  <Label className="text-muted-foreground">Special Requirements</Label>
                  <p className="font-medium whitespace-pre-wrap">{selectedRequest.special_requirements}</p>
                </div>
              )}

              <div>
                <Label className="text-muted-foreground">Status</Label>
                <div className="mt-1">{getStatusBadge(selectedRequest.status)}</div>
              </div>

              {selectedRequest.status === "approved" && selectedRequest.approval_notes && (
                <div>
                  <Label className="text-muted-foreground">Approval Notes</Label>
                  <p className="font-medium whitespace-pre-wrap">{selectedRequest.approval_notes}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
