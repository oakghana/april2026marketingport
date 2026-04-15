"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, CheckCircle, Clock, X } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"

interface EditMeetingPageProps {
  params: Promise<{ id: string }>
}

interface MeetingData {
  id: string
  title: string
  status: string
  request_number: string
  location: string
  meeting_date: string
  requester: { full_name: string }
}

export default function EditMeetingPage({ params }: EditMeetingPageProps) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const [id, setId] = useState<string>("")
  const [meeting, setMeeting] = useState<MeetingData | null>(null)
  const [status, setStatus] = useState<string>("")
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    params.then((p) => setId(p.id))
  }, [params])

  useEffect(() => {
    if (!loading && !user) {
      router.push("/")
    }
  }, [loading, user, router])

  useEffect(() => {
    if (!id || !user) return

    const fetchMeeting = async () => {
      try {
        const response = await fetch(`/api/meeting-requests/${id}`)
        const result = await response.json()

        if (!result.success) {
          throw new Error(result.error || "Failed to load meeting")
        }

        const meetingData = result.data

        // CRITICAL: Block editing if request has been assigned by marketing department
        if (meetingData.has_marketing_assignment) {
          toast({
            title: "Cannot Edit - Request Assigned",
            description: "This meeting request has been assigned by the marketing department and can no longer be edited. Please contact your marketing head for changes.",
            variant: "destructive",
          })
          router.push(`/dashboard/marketing/meetings/${id}`)
          return
        }

        setMeeting(meetingData)
        setStatus(meetingData.status)
      } catch (error) {
        console.error("Failed to fetch meeting:", error)
        toast({
          title: "Error",
          description: "Failed to load meeting details",
          variant: "destructive",
        })
        router.push("/dashboard/marketing/meetings")
      } finally {
        setIsLoading(false)
      }
    }

    fetchMeeting()
  }, [id, user, toast, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!meeting || !status) return

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/marketing/meetings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })

      const result = await response.json()
      if (!result.success) {
        throw new Error(result.error || "Failed to update status")
      }

      toast({
        title: "Status Updated",
        description: `Meeting status changed to ${status}`,
      })

      router.push(`/dashboard/marketing/meetings/${id}`)
    } catch (error) {
      console.error("Failed to update status:", error)
      toast({
        title: "Error",
        description: "Failed to update meeting status",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-500" />
      default:
        return <X className="h-4 w-4 text-gray-500" />
    }
  }

  if (loading || isLoading || !user || !meeting) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-muted-foreground">Loading meeting details...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/dashboard/marketing/meetings/${id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Update Meeting Status</h1>
          <p className="text-muted-foreground mt-1">Change assignment status for head office marketing</p>
        </div>
      </div>

      {/* Meeting Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {meeting.title}
            <Badge variant="outline">{meeting.request_number}</Badge>
          </CardTitle>
          <CardDescription>
            Requested by {meeting.requester?.full_name} • {new Date(meeting.meeting_date).toLocaleDateString()}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 text-sm">
            <div><strong>Location:</strong> {meeting.location}</div>
            <div className="flex items-center gap-2">
              <strong>Current Status:</strong> 
              {getStatusIcon(meeting.status)}
              <Badge variant="outline">{meeting.status}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Status Update Form */}
      <Card>
        <CardHeader>
          <CardTitle>Update Assignment Status</CardTitle>
          <CardDescription>Update the status to track progress of assigned meeting tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="status">Task Status</Label>
              <Select value={status} onValueChange={setStatus} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select status..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-yellow-500" />
                      Pending
                    </div>
                  </SelectItem>
                  <SelectItem value="completed">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      Completed
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Update to reflect the current progress of the assigned meeting tasks
              </p>
            </div>

            <div className="flex gap-4 pt-4">
              <Link href={`/dashboard/marketing/meetings/${id}`}>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button 
                type="submit" 
                disabled={isSubmitting || status === meeting.status}
              >
                {isSubmitting ? "Updating..." : "Update Status"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
