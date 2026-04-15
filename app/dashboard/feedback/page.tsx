"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { normalizeRoleName } from "@/lib/roles"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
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
import { MessageSquare, Plus, Star, Calendar, User, AlertCircle, CheckCircle2, Clock, XCircle } from "lucide-react"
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
  reviewed_by_profile?: {
    full_name: string
  }
}

export default function FeedbackPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [feedback, setFeedback] = useState<Feedback[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedTab, setSelectedTab] = useState("all")
  
  // Form state
  const [formData, setFormData] = useState({
    feedback_type: "general",
    subject: "",
    message: "",
    rating: 0,
  })

  const normalizedRole = normalizeRoleName(user?.role_name)

  const isHOMarketing = ["marketing-head-office", "marketing-head", "marketing-staff-ho", "admin", "director"].includes(
    normalizedRole
  )

  useEffect(() => {
    loadFeedback()
  }, [selectedTab])

  const loadFeedback = async () => {
    try {
      setLoading(true)
      const queryParams = new URLSearchParams()
      if (selectedTab !== "all") {
        queryParams.append("status", selectedTab)
      }
      // Staff and non-staff users should only see their own feedback
      if (!isHOMarketing) {
        queryParams.append("myFeedback", "true")
      }

      const queryString = queryParams.toString()
      const url = queryString ? `/api/feedback?${queryString}` : "/api/feedback"

      const response = await fetch(url)
      if (!response.ok) {
        const errorPayload = await response.json().catch(() => ({}))
        throw new Error(errorPayload?.error || `Failed to load feedback (status ${response.status})`)
      }

      const data = await response.json()
      setFeedback(data.feedback || [])
    } catch (error: any) {
      console.error("Error loading feedback:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to load feedback",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.subject.trim() || !formData.message.trim()) {
      toast({
        title: "Validation Error",
        description: "Subject and message are required",
        variant: "destructive",
      })
      return
    }

    if (!user?.email || !user?.full_name) {
      toast({
        title: "Error",
        description: "User information not available. Please try refreshing the page.",
        variant: "destructive",
      })
      return
    }

    try {
      setSubmitting(true)
      
      // Include required submitter information from authenticated user
      const submissionData = {
        ...formData,
        rating: formData.rating > 0 ? formData.rating : null,
        submitter_email: user.email,
        submitter_name: user.full_name,
        submitter_type: normalizedRole === "non-staff" ? "client" : "staff",
      }

      console.log("[Feedback] Submitting feedback:", { ...submissionData, message: submissionData.message.substring(0, 50) + "..." })
      
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submissionData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to submit feedback")
      }

      const data = await response.json()
      
      toast({
        title: "Success",
        description: data.message || "Feedback submitted successfully. Thank you!",
      })

      setDialogOpen(false)
      setFormData({
        feedback_type: "general",
        subject: "",
        message: "",
        rating: 0,
      })
      loadFeedback()
    } catch (error: any) {
      console.error("Error submitting feedback:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to submit feedback",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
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

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Feedback</h1>
          <p className="text-muted-foreground mt-1">
            {isHOMarketing
              ? "View and manage all customer feedback"
              : "Share your feedback with us"}
          </p>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Submit Feedback
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Submit Feedback</DialogTitle>
              <DialogDescription>
                Share your thoughts, suggestions, or concerns with us. All feedback is confidential.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="feedback_type">Feedback Type *</Label>
                <Select
                  value={formData.feedback_type}
                  onValueChange={(value) => setFormData({ ...formData, feedback_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="compliment">Compliment</SelectItem>
                    <SelectItem value="complaint">Complaint</SelectItem>
                    <SelectItem value="suggestion">Suggestion</SelectItem>
                    <SelectItem value="general">General Feedback</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rating">Rating (Optional)</Label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFormData({ ...formData, rating: star })}
                      className="focus:outline-none"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= formData.rating
                            ? "fill-yellow-400 text-yellow-400"
                            : "text-gray-300"
                        }`}
                      />
                    </button>
                  ))}
                  {formData.rating > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setFormData({ ...formData, rating: 0 })}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="subject">Subject *</Label>
                <Input
                  id="subject"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="Brief summary of your feedback"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Message *</Label>
                <Textarea
                  id="message"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Please provide detailed feedback..."
                  rows={6}
                  required
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  🔒 Your feedback is <strong>confidential</strong> and will only be viewed by the Head Office Marketing team.
                </p>
              </div>

              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Submitting..." : "Submit Feedback"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="resolved">Resolved</TabsTrigger>
        </TabsList>

        <TabsContent value={selectedTab} className="space-y-4">
          {loading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Loading feedback...</p>
            </div>
          ) : feedback.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No feedback found</p>
              </CardContent>
            </Card>
          ) : (
            feedback.map((item) => (
              <Card key={item.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-xl">{item.subject}</CardTitle>
                        <Badge className={getTypeColor(item.feedback_type)}>
                          {item.feedback_type}
                        </Badge>
                      </div>
                      <CardDescription>
                        <div className="flex items-center gap-4 text-sm">
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {item.submitter_name} ({item.submitter_type})
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(item.created_at), "MMM dd, yyyy")}
                          </span>
                          {item.rating && (
                            <span className="flex items-center gap-1">
                              <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                              {item.rating}/5
                            </span>
                          )}
                        </div>
                      </CardDescription>
                    </div>
                    <Badge className={getStatusColor(item.status)}>
                      <span className="flex items-center gap-1">
                        {getStatusIcon(item.status)}
                        {item.status.replace("_", " ")}
                      </span>
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{item.message}</p>
                  </div>

                  {item.response && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <p className="text-sm font-medium text-green-900 mb-2">Response from HO Marketing:</p>
                      <p className="text-sm text-green-800 whitespace-pre-wrap">{item.response}</p>
                      {item.reviewed_by_profile && item.reviewed_at && (
                        <p className="text-xs text-green-700 mt-2">
                          By {item.reviewed_by_profile.full_name} on{" "}
                          {format(new Date(item.reviewed_at), "MMM dd, yyyy")}
                        </p>
                      )}
                    </div>
                  )}

                  {isHOMarketing && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          window.location.href = `/dashboard/feedback/${item.id}`
                        }}
                      >
                        View Details
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
