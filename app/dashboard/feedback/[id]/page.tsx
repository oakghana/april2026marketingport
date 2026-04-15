"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { normalizeRoleName } from "@/lib/roles"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ArrowLeft, MessageSquare, Star, Calendar, User, Mail, AlertCircle, CheckCircle2, Clock, XCircle, Shield, UserPlus, Users, ClipboardList } from "lucide-react"
import { format } from "date-fns"

interface Feedback {
  id: string
  feedback_type: string
  subject: string
  message: string
  rating: number | null
  status: string
  priority: string
  submitter_name: string
  submitter_email: string
  submitter_type: string
  created_at: string
  reviewed_at: string | null
  response: string | null
  reviewed_by: string | null
  reviewed_by_profile?: {
    full_name: string
    email: string
  }
}

interface Assignment {
  id: string
  feedback_id: string
  assigned_to: string
  assigned_by: string
  status: string
  instructions: string | null
  progress_notes: string | null
  due_at: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
  assignee?: {
    id: string
    full_name: string
    email: string
  }
  assigner?: {
    id: string
    full_name: string
    email: string
  }
}

interface StaffMember {
  id: string
  full_name: string
  email: string
  role_name: string
}

export default function FeedbackDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { user } = useAuth()
  const { toast } = useToast()
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [loading, setLoading] = useState(true)
  const [responding, setResponding] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [assignmentsLoading, setAssignmentsLoading] = useState(false)
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([])
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [assigning, setAssigning] = useState(false)
  
  // Response form state
  const [responseData, setResponseData] = useState({
    response: "",
    status: "",
    priority: "",
  })

  // Assignment form state
  const [assignmentData, setAssignmentData] = useState({
    assigned_to: "",
    instructions: "",
    due_at: "",
  })

  const normalizedRole = normalizeRoleName(user?.role_name)

  const isHOMarketing = ["marketing-head-office", "marketing-head", "marketing-staff-ho", "admin", "director"].includes(
    normalizedRole
  )

  const canAssign = ["marketing-head-office", "marketing-head", "admin", "director"].includes(normalizedRole)

  useEffect(() => {
    loadFeedback()
    if (isHOMarketing) {
      loadAssignments()
      loadStaffMembers()
    }
  }, [params.id, isHOMarketing])

  const loadFeedback = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/feedback/${params.id}`)
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("Feedback not found")
        }
        const errorPayload = await response.json().catch(() => ({}))
        throw new Error(errorPayload?.error || `Failed to load feedback (status ${response.status})`)
      }

      const data = await response.json()
      setFeedback(data.feedback)
      setResponseData({
        response: data.feedback.response || "",
        status: data.feedback.status || "",
        priority: data.feedback.priority || "",
      })
    } catch (error: any) {
      console.error("Error loading feedback:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to load feedback",
        variant: "destructive",
      })
      setTimeout(() => router.push("/dashboard/feedback"), 2000)
    } finally {
      setLoading(false)
    }
  }

  const loadAssignments = async () => {
    try {
      setAssignmentsLoading(true)
      const response = await fetch(`/api/feedback/${params.id}/assignments`)
      
      if (response.ok) {
        const data = await response.json()
        setAssignments(data.data || [])
      }
    } catch (error) {
      console.error("Error loading assignments:", error)
    } finally {
      setAssignmentsLoading(false)
    }
  }

  const loadStaffMembers = async () => {
    try {
      const response = await fetch("/api/users?role=marketing-staff-ho,marketing-head,marketing-head-office")
      if (response.ok) {
        const data = await response.json()
        setStaffMembers(data.users || [])
      }
    } catch (error) {
      console.error("Error loading staff:", error)
    }
  }

  const handleAssignStaff = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!assignmentData.assigned_to) {
      toast({
        title: "Error",
        description: "Please select a staff member",
        variant: "destructive",
      })
      return
    }

    try {
      setAssigning(true)
      
      const response = await fetch(`/api/feedback/${params.id}/assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(assignmentData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to assign staff")
      }

      toast({
        title: "Success",
        description: "Staff member assigned successfully",
      })

      setAssignDialogOpen(false)
      setAssignmentData({ assigned_to: "", instructions: "", due_at: "" })
      loadAssignments()
      loadFeedback() // Refresh to show updated status
    } catch (error: any) {
      console.error("Error assigning staff:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to assign staff",
        variant: "destructive",
      })
    } finally {
      setAssigning(false)
    }
  }

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!isHOMarketing) {
      toast({
        title: "Access Denied",
        description: "Only HO Marketing team can update feedback",
        variant: "destructive",
      })
      return
    }

    try {
      setUpdating(true)
      
      const response = await fetch(`/api/feedback/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: responseData.status,
          priority: responseData.priority,
          response: responseData.response.trim() || null,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to update feedback")
      }

      const data = await response.json()
      
      toast({
        title: "Success",
        description: data.message || "Feedback updated successfully",
      })

      loadFeedback()
    } catch (error: any) {
      console.error("Error updating feedback:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to update feedback",
        variant: "destructive",
      })
    } finally {
      setUpdating(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "in_review":
        return "bg-blue-100 text-blue-800"
      case "resolved":
        return "bg-green-100 text-green-800"
      case "closed":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />
      case "in_review":
        return <AlertCircle className="h-4 w-4" />
      case "resolved":
        return <CheckCircle2 className="h-4 w-4" />
      case "closed":
        return <XCircle className="h-4 w-4" />
      default:
        return <AlertCircle className="h-4 w-4" />
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case "compliment":
        return "bg-green-100 text-green-800"
      case "complaint":
        return "bg-red-100 text-red-800"
      case "suggestion":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-blue-100 text-blue-800"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800"
      case "medium":
        return "bg-yellow-100 text-yellow-800"
      case "low":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading feedback details...</p>
        </div>
      </div>
    )
  }

  if (!feedback) {
    return (
      <div className="container mx-auto py-6">
        <Card>
          <CardContent className="py-12 text-center">
            <AlertCircle className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Feedback not found</p>
            <Button onClick={() => router.push("/dashboard/feedback")} className="mt-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Feedback
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => router.push("/dashboard/feedback")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Feedback Details</h1>
          <p className="text-muted-foreground mt-1">View and manage feedback submission</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-2xl">{feedback.subject}</CardTitle>
                    <Badge className={getTypeColor(feedback.feedback_type)}>
                      {feedback.feedback_type}
                    </Badge>
                  </div>
                  <CardDescription>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Submitted {format(new Date(feedback.created_at), "MMM dd, yyyy 'at' h:mm a")}
                      </span>
                      {feedback.rating && (
                        <span className="flex items-center gap-1">
                          <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                          {feedback.rating}/5
                        </span>
                      )}
                    </div>
                  </CardDescription>
                </div>
                <Badge className={getStatusColor(feedback.status)}>
                  <span className="flex items-center gap-1">
                    {getStatusIcon(feedback.status)}
                    {feedback.status.replace("_", " ")}
                  </span>
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold mb-2">Feedback Message</h3>
                <div className="bg-muted p-4 rounded-lg">
                  <p className="text-sm whitespace-pre-wrap">{feedback.message}</p>
                </div>
              </div>

              {feedback.response && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-start gap-2 mb-2">
                    <Shield className="h-5 w-5 text-green-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-green-900">Response from HO Marketing</p>
                      {feedback.reviewed_by_profile && feedback.reviewed_at && (
                        <p className="text-xs text-green-700">
                          By {feedback.reviewed_by_profile.full_name} on{" "}
                          {format(new Date(feedback.reviewed_at), "MMM dd, yyyy 'at' h:mm a")}
                        </p>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-green-800 whitespace-pre-wrap pl-7">{feedback.response}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {canAssign && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Assign to Staff</CardTitle>
                    <CardDescription>Task HO marketing staff to handle this feedback</CardDescription>
                  </div>
                  <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
                    <DialogTrigger asChild>
                      <Button>
                        <UserPlus className="mr-2 h-4 w-4" />
                        Assign Staff
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Assign Staff Member</DialogTitle>
                        <DialogDescription>
                          Select a HO marketing staff member to handle this feedback
                        </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleAssignStaff} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="assigned_to">Staff Member *</Label>
                          <Select
                            value={assignmentData.assigned_to}
                            onValueChange={(value) => setAssignmentData({ ...assignmentData, assigned_to: value })}
                            required
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select staff member" />
                            </SelectTrigger>
                            <SelectContent>
                              {staffMembers.map((staff) => (
                                <SelectItem key={staff.id} value={staff.id}>
                                  {staff.full_name} ({staff.email})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="due_at">Due Date (Optional)</Label>
                          <Input
                            type="datetime-local"
                            id="due_at"
                            value={assignmentData.due_at}
                            onChange={(e) => setAssignmentData({ ...assignmentData, due_at: e.target.value })}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="instructions">Instructions (Optional)</Label>
                          <Textarea
                            id="instructions"
                            value={assignmentData.instructions}
                            onChange={(e) => setAssignmentData({ ...assignmentData, instructions: e.target.value })}
                            placeholder="Provide specific instructions for handling this feedback..."
                            rows={4}
                          />
                        </div>

                        <DialogFooter>
                          <Button type="button" variant="outline" onClick={() => setAssignDialogOpen(false)}>
                            Cancel
                          </Button>
                          <Button type="submit" disabled={assigning}>
                            {assigning ? "Assigning..." : "Assign"}
                          </Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                {assignmentsLoading ? (
                  <div className="text-center py-8">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Loading assignments...</p>
                  </div>
                ) : assignments.length === 0 ? (
                  <div className="text-center py-8 border-2 border-dashed rounded-lg">
                    <ClipboardList className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">No assignments yet</p>
                    <p className="text-xs text-muted-foreground mt-1">Click "Assign Staff" to delegate this feedback</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {assignments.map((assignment) => (
                      <div key={assignment.id} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3">
                            <Users className="h-5 w-5 text-muted-foreground mt-0.5" />
                            <div>
                              <p className="font-medium">{assignment.assignee?.full_name}</p>
                              <p className="text-sm text-muted-foreground">{assignment.assignee?.email}</p>
                            </div>
                          </div>
                          <Badge
                            className={
                              assignment.status === "completed"
                                ? "bg-green-100 text-green-800"
                                : assignment.status === "in_progress"
                                ? "bg-blue-100 text-blue-800"
                                : assignment.status === "blocked"
                                ? "bg-red-100 text-red-800"
                                : "bg-yellow-100 text-yellow-800"
                            }
                          >
                            {assignment.status.replace("_", " ")}
                          </Badge>
                        </div>
                        
                        {assignment.instructions && (
                          <div className="bg-muted p-3 rounded text-sm">
                            <p className="font-medium mb-1">Instructions:</p>
                            <p className="whitespace-pre-wrap">{assignment.instructions}</p>
                          </div>
                        )}

                        {assignment.progress_notes && (
                          <div className="bg-blue-50 p-3 rounded text-sm">
                            <p className="font-medium mb-1 text-blue-900">Progress Notes:</p>
                            <p className="whitespace-pre-wrap text-blue-800">{assignment.progress_notes}</p>
                          </div>
                        )}

                        <div className="flex gap-4 text-xs text-muted-foreground">
                          <span>Assigned: {format(new Date(assignment.created_at), "MMM dd, yyyy")}</span>
                          {assignment.due_at && (
                            <span>Due: {format(new Date(assignment.due_at), "MMM dd, yyyy")}</span>
                          )}
                          {assignment.completed_at && (
                            <span className="text-green-600">
                              Completed: {format(new Date(assignment.completed_at), "MMM dd, yyyy")}
                            </span>
                          )}
                        </div>
                        
                        <div className="text-xs text-muted-foreground">
                          Assigned by: {assignment.assigner?.full_name}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {isHOMarketing && (
            <Card>
              <CardHeader>
                <CardTitle>Manage Feedback</CardTitle>
                <CardDescription>Update status, priority, and add response</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateStatus} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="status">Status *</Label>
                      <Select
                        value={responseData.status}
                        onValueChange={(value) => setResponseData({ ...responseData, status: value })}
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="in_review">In Review</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                          <SelectItem value="closed">Closed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="priority">Priority *</Label>
                      <Select
                        value={responseData.priority}
                        onValueChange={(value) => setResponseData({ ...responseData, priority: value })}
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="response">Response to Submitter</Label>
                    <Textarea
                      id="response"
                      value={responseData.response}
                      onChange={(e) => setResponseData({ ...responseData, response: e.target.value })}
                      placeholder="Provide a response to the submitter (optional)..."
                      rows={6}
                    />
                    <p className="text-xs text-muted-foreground">
                      🔒 This response will be visible to the feedback submitter
                    </p>
                  </div>

                  <div className="flex gap-2 justify-end">
                    <Button type="button" variant="outline" onClick={() => router.push("/dashboard/feedback")}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={updating}>
                      {updating ? "Updating..." : "Update Feedback"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Submitter Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                  <User className="h-4 w-4" />
                  Name
                </div>
                <p className="font-medium">{feedback.submitter_name}</p>
              </div>
              <div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                  <Mail className="h-4 w-4" />
                  Email
                </div>
                <p className="font-medium">{feedback.submitter_email}</p>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Type</div>
                <Badge variant="outline">{feedback.submitter_type}</Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Feedback Metadata</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm text-muted-foreground mb-1">Priority</div>
                <Badge className={getPriorityColor(feedback.priority)}>
                  {feedback.priority || "Not set"}
                </Badge>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Feedback Type</div>
                <Badge className={getTypeColor(feedback.feedback_type)}>
                  {feedback.feedback_type}
                </Badge>
              </div>
              {feedback.rating && (
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Rating</div>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-4 w-4 ${
                          star <= feedback.rating!
                            ? "fill-yellow-400 text-yellow-400"
                            : "text-gray-300"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
              <div>
                <div className="text-sm text-muted-foreground mb-1">Created</div>
                <p className="text-sm">{format(new Date(feedback.created_at), "MMM dd, yyyy 'at' h:mm a")}</p>
              </div>
              {feedback.reviewed_at && (
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Last Updated</div>
                  <p className="text-sm">{format(new Date(feedback.reviewed_at), "MMM dd, yyyy 'at' h:mm a")}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
