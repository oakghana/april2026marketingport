"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
import { Loader2, MessageSquare, Star, ShieldCheck } from "lucide-react"

export default function FeedbackSubmitPage() {
  const router = useRouter()
  const { toast } = useToast()
  
  const [loading, setLoading] = useState(false)
  const [userProfile, setUserProfile] = useState<any>(null)
  const [formData, setFormData] = useState({
    submitter_email: "",
    submitter_name: "",
    submitter_type: "staff" as "staff" | "client" | "non-staff",
    feedback_type: "service_quality" as string,
    rating: 0,
    subject: "",
    message: "",
    is_anonymous: false,
  })

  useEffect(() => {
    fetchUserProfile()
  }, [])

  const fetchUserProfile = async () => {
    try {
      const response = await fetch("/api/user/profile")
      if (response.ok) {
        const data = await response.json()
        if (data.profile) {
          setUserProfile(data.profile)
          setFormData(prev => ({
            ...prev,
            submitter_email: data.profile.email || "",
            submitter_name: data.profile.full_name || "",
            submitter_type: data.profile.user_type === "non-staff" ? "non-staff" : "staff",
          }))
        }
      }
    } catch (error) {
      console.error("Error fetching user profile:", error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (!formData.submitter_email || !formData.submitter_name || !formData.subject || !formData.message) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    if (!formData.submitter_email.includes("@")) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address",
        variant: "destructive",
      })
      return
    }

    setLoading(true)

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: "Feedback Submitted!",
          description: "Thank you for your feedback. We truly appreciate your input.",
        })

        // Reset form
        setFormData({
          submitter_email: userProfile?.email || "",
          submitter_name: userProfile?.full_name || "",
          submitter_type: userProfile?.user_type === "non-staff" ? "non-staff" : "staff",
          feedback_type: "service_quality",
          rating: 0,
          subject: "",
          message: "",
          is_anonymous: false,
        })

        // Show confirmation message
        setTimeout(() => {
          router.push("/dashboard")
        }, 2000)
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to submit feedback",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error submitting feedback:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const feedbackTypes = [
    { value: "service_quality", label: "Service Quality" },
    { value: "product_quality", label: "Product Quality" },
    { value: "staff_behavior", label: "Staff Behavior" },
    { value: "response_time", label: "Response Time" },
    { value: "pricing", label: "Pricing" },
    { value: "suggestion", label: "Suggestion" },
    { value: "complaint", label: "Complaint" },
    { value: "compliment", label: "Compliment" },
    { value: "other", label: "Other" },
  ]

  return (
    <div className="container mx-auto py-8 max-w-3xl">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <MessageSquare className="h-8 w-8 text-primary" />
            <div>
              <CardTitle className="text-2xl">Share Your Feedback</CardTitle>
              <CardDescription>
                Help us improve our services. Your feedback is valuable and confidential.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Privacy Notice */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-semibold text-green-900 text-sm mb-1">
                    Your Privacy is Protected
                  </h4>
                  <p className="text-sm text-green-700">
                    All feedback is confidential and will only be reviewed by our Head Office Marketing team.
                    You can also submit anonymously if you prefer.
                  </p>
                </div>
              </div>
            </div>

            {/* Submitter Information */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Your Information</h3>
              
              <div className="space-y-2">
                <Label htmlFor="name">
                  Your Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  value={formData.submitter_name}
                  onChange={(e) => setFormData({ ...formData, submitter_name: e.target.value })}
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">
                  Email Address <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.submitter_email}
                  onChange={(e) => setFormData({ ...formData, submitter_email: e.target.value })}
                  placeholder="your.email@example.com"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  We'll use this to send you a confirmation and any follow-up if needed
                </p>
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="space-y-0.5">
                  <Label htmlFor="anonymous" className="text-sm font-medium">
                    Submit Anonymously
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Your identity will be hidden from the review dashboard
                  </p>
                </div>
                <Switch
                  id="anonymous"
                  checked={formData.is_anonymous}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_anonymous: checked })}
                />
              </div>
            </div>

            {/* Feedback Details */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Feedback Details</h3>

              <div className="space-y-2">
                <Label htmlFor="feedbackType">
                  Feedback Type <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.feedback_type}
                  onValueChange={(value) => setFormData({ ...formData, feedback_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {feedbackTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Overall Rating (Optional)</Label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFormData({ ...formData, rating: star })}
                      className="transition-colors"
                    >
                      <Star
                        className={`h-8 w-8 ${
                          star <= formData.rating
                            ? "fill-yellow-400 text-yellow-400"
                            : "text-gray-300"
                        }`}
                      />
                    </button>
                  ))}
                  {formData.rating > 0 && (
                    <span className="text-sm text-muted-foreground ml-2">
                      {formData.rating} star{formData.rating !== 1 ? "s" : ""}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="subject">
                  Subject <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="subject"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="Brief summary of your feedback"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">
                  Your Feedback <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="message"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Please share your detailed feedback..."
                  className="min-h-[150px]"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Be as specific as possible to help us understand and address your feedback
                </p>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex gap-3">
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Feedback"
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/dashboard")}
                disabled={loading}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
