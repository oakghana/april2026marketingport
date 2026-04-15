"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"

interface MeetingFormProtocolProps {
  onSuccessRedirect?: string
  editMode?: boolean
  meetingId?: string
}

export function MeetingFormProtocol({ onSuccessRedirect, editMode = false, meetingId }: MeetingFormProtocolProps) {
  const router = useRouter()
  const { toast } = useToast()
  const { user } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loadingMeeting, setLoadingMeeting] = useState(editMode)

  // Form fields matching the screenshot
  const [selectedDepartment, setSelectedDepartment] = useState("")
  const [selectedRank, setSelectedRank] = useState("")
  const [numberOfParticipants, setNumberOfParticipants] = useState("")
  const [meetingDate, setMeetingDate] = useState("")
  const [timeAndDuration, setTimeAndDuration] = useState("")
  const [durationHours, setDurationHours] = useState("")
  const [requireWater, setRequireWater] = useState("")
  const [requireSnack, setRequireSnack] = useState("")
  const [requireChocolate, setRequireChocolate] = useState("")
  const [requireLunch, setRequireLunch] = useState("")
  const [meetingPurpose, setMeetingPurpose] = useState("")

  // Check if lunch should be available (only if duration > 4 hours)
  const isLunchAvailable = durationHours && parseFloat(durationHours) > 4

  // Lookup data
  const [departments, setDepartments] = useState<Array<{ id: number; name: string }>>([])
  const [ranks, setRanks] = useState<Array<{ id: number; name: string }>>([])
  const [loadingDepartments, setLoadingDepartments] = useState(true)
  const [loadingRanks, setLoadingRanks] = useState(true)

  // Fetch departments and ranks
  useEffect(() => {
    const fetchLookupData = async () => {
      try {
        const [departmentsResponse, ranksResponse] = await Promise.all([
          fetch("/api/lookup/departments"),
          fetch("/api/lookup/ranks"),
        ])

        if (departmentsResponse.ok) {
          const deptData = await departmentsResponse.json()
          setDepartments(Array.isArray(deptData) ? deptData : [])
        }

        if (ranksResponse.ok) {
          const rankData = await ranksResponse.json()
          setRanks(Array.isArray(rankData) ? rankData : [])
        }
      } catch (error) {
        console.error("[MeetingForm] Error fetching lookup data:", error)
        toast({
          title: "Warning",
          description: "Unable to load dropdown options",
          variant: "destructive",
        })
      } finally {
        setLoadingDepartments(false)
        setLoadingRanks(false)
      }
    }

    fetchLookupData()
  }, [toast])

  // Auto-fill department and rank for staff users
  useEffect(() => {
    if (!user || editMode) return

    // If user has department, auto-fill and lock it
    if (user.department_name && !selectedDepartment) {
      console.log("[MeetingForm] Auto-filling department:", user.department_name)
      setSelectedDepartment(user.department_name.toUpperCase())
    }

    // If user has rank, auto-fill it
    if (user.rank && !selectedRank) {
      console.log("[MeetingForm] Auto-filling rank:", user.rank)
      setSelectedRank(user.rank)
    }
  }, [user, editMode, selectedDepartment, selectedRank])

  // Load existing meeting data in edit mode
  useEffect(() => {
    if (!editMode || !meetingId || !user) return

    const loadMeetingData = async () => {
      try {
        setLoadingMeeting(true)
        console.log("[MeetingFormProtocol] Loading meeting data for ID:", meetingId)
        const response = await fetch(`/api/marketing/meetings/${meetingId}`)
        const result = await response.json()

        console.log("[MeetingFormProtocol] API Response:", result)

        if (!result.success) {
          console.error("[MeetingFormProtocol] API returned error:", result.error)
          toast({
            title: "Error",
            description: result.error || "Failed to load meeting details",
            variant: "destructive",
          })
          return
        }

        const meeting = result.data
        console.log("[MeetingFormProtocol] Meeting data:", meeting)
        console.log("[MeetingFormProtocol] custom_department:", meeting.custom_department)
        console.log("[MeetingFormProtocol] custom_rank:", meeting.custom_rank)

        // Populate form fields - use custom_department and custom_rank (text fields)
        if (meeting.custom_department) {
          console.log("[MeetingFormProtocol] Setting department to:", meeting.custom_department)
          setSelectedDepartment(meeting.custom_department)
        }
        if (meeting.custom_rank) {
          console.log("[MeetingFormProtocol] Setting rank to:", meeting.custom_rank)
          setSelectedRank(meeting.custom_rank)
        }
        if (meeting.attendee_count) setNumberOfParticipants(meeting.attendee_count.toString())
        if (meeting.meeting_date) {
          const date = new Date(meeting.meeting_date)
          setMeetingDate(date.toISOString().split("T")[0])
        }
        if (meeting.duration_hours) {
          setTimeAndDuration(meeting.duration_hours.toString())
          setDurationHours(meeting.duration_hours.toString())
        }
        setRequireWater(meeting.require_water ? "YES" : "NO")
        setRequireSnack(meeting.require_snack ? "YES" : "NO")
        setRequireChocolate(meeting.require_chocolate ? "YES" : "NO")
        setRequireLunch(meeting.require_lunch ? "YES" : "NO")
        if (meeting.agenda) setMeetingPurpose(meeting.agenda)
      } catch (error: any) {
        console.error("[MeetingFormProtocol] Error loading meeting:", error)
        toast({
          title: "Error",
          description: error.message || "Failed to load meeting details",
          variant: "destructive",
        })
      } finally {
        setLoadingMeeting(false)
      }
    }

    loadMeetingData()
  }, [editMode, meetingId, user, toast])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user) {
      toast({
        title: "Authentication Required",
        description: "You must be logged in to submit a meeting request.",
        variant: "destructive",
      })
      return
    }

    // Validation
    if (!selectedDepartment) {
      toast({
        title: "Validation Error",
        description: "Please select a department.",
        variant: "destructive",
      })
      return
    }

    if (!meetingDate) {
      toast({
        title: "Validation Error",
        description: "Please select a meeting date.",
        variant: "destructive",
      })
      return
    }

    if (!numberOfParticipants || parseInt(numberOfParticipants) <= 0) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid number of participants.",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)

      // Combine meeting date and time
      let meetingDateTime = new Date(meetingDate)
      if (timeAndDuration) {
        const [hours, minutes] = timeAndDuration.split(':')
        meetingDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0)
      }

      // Build payload - save department and rank as text
      const payload = {
        custom_department: selectedDepartment.toUpperCase(), // Save as uppercase text
        custom_rank: selectedRank || null, // Save as text
        attendee_count: parseInt(numberOfParticipants),
        meeting_date: meetingDateTime.toISOString(),
        duration_hours: durationHours ? parseFloat(durationHours) : null,
        require_water: requireWater === "YES",
        require_snack: requireSnack === "YES",
        require_chocolate: requireChocolate === "YES",
        require_lunch: isLunchAvailable ? (requireLunch === "YES") : false,
        agenda: meetingPurpose || null,
        title: `Meeting - ${selectedDepartment.toUpperCase()}`,
        status: "pending",
        requested_by: user.id,
      }

      const url = editMode ? `/api/marketing/meetings/${meetingId}` : "/api/meeting-requests"
      const method = editMode ? "PATCH" : "POST"

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || `Failed to ${editMode ? "update" : "create"} meeting request`)
      }

      toast({
        title: editMode ? "Meeting Updated" : "Meeting Created",
        description: editMode 
          ? "Your meeting request has been updated successfully."
          : "Your meeting request has been submitted successfully.",
      })

      if (onSuccessRedirect) {
        router.push(onSuccessRedirect)
      } else {
        router.push("/dashboard/marketing/meetings")
      }
    } catch (error: any) {
      console.error("[MeetingForm] Submission error:", error)
      toast({
        title: "Submission Failed",
        description: error?.message || `We couldn't ${editMode ? 'update' : 'submit'} your meeting request. Please try again.`,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loadingMeeting) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Department Input */}
      <div className="space-y-2">
        <Label htmlFor="department">
          Department *
          {user?.department_name && (
            <span className="text-xs text-muted-foreground ml-2">(Auto-filled from your profile)</span>
          )}
        </Label>
        <Input
          id="department"
          type="text"
          placeholder="Enter your department (e.g., MARKETING, HR, FINANCE)"
          value={selectedDepartment}
          onChange={(e) => setSelectedDepartment(e.target.value.toUpperCase())}
          required
          style={{ textTransform: 'uppercase' }}
          disabled={!!user?.department_name}
          className={user?.department_name ? "bg-muted cursor-not-allowed" : ""}
        />
        {user?.department_name && (
          <p className="text-xs text-muted-foreground">
            Your department is set by your profile. Contact admin to change it.
          </p>
        )}
      </div>

      {/* Rank Input */}
      <div className="space-y-2">
        <Label htmlFor="rank">
          Rank
          {user?.rank && (
            <span className="text-xs text-muted-foreground ml-2">(Auto-filled from your profile)</span>
          )}
        </Label>
        <Input
          id="rank"
          type="text"
          placeholder="Enter your rank (e.g., Manager, Director, Senior Officer)"
          value={selectedRank}
          onChange={(e) => setSelectedRank(e.target.value)}
          disabled={!!user?.rank}
          className={user?.rank ? "bg-muted cursor-not-allowed" : ""}
        />
        {user?.rank && (
          <p className="text-xs text-muted-foreground">
            Your rank is set by your profile. Contact admin to change it.
          </p>
        )}
      </div>

      {/* Number of Participants */}
      <div className="space-y-2">
        <Label htmlFor="participants">Number of Participants</Label>
        <Input
          id="participants"
          type="number"
          min="1"
          placeholder="Enter the Number of Participants"
          value={numberOfParticipants}
          onChange={(e) => setNumberOfParticipants(e.target.value)}
          required
        />
      </div>

      {/* Date For Meeting */}
      <div className="space-y-2">
        <Label htmlFor="meetingDate">Date For Meeting</Label>
        <Input
          id="meetingDate"
          type="date"
          value={meetingDate}
          onChange={(e) => setMeetingDate(e.target.value)}
          required
        />
      </div>

      {/* Meeting Start Time */}
      <div className="space-y-2">
        <Label htmlFor="timeDuration">Meeting Start Time</Label>
        <Input
          id="timeDuration"
          type="time"
          value={timeAndDuration}
          onChange={(e) => setTimeAndDuration(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Select the start time for your meeting
        </p>
      </div>

      {/* Duration in Hours (for lunch logic) */}
      <div className="space-y-2">
        <Label htmlFor="durationHours">Duration (Hours)</Label>
        <Input
          id="durationHours"
          type="number"
          step="0.5"
          min="0"
          placeholder="Enter duration in hours (e.g., 2.5)"
          value={durationHours}
          onChange={(e) => {
            setDurationHours(e.target.value)
            // Reset lunch selection if duration becomes <= 4 hours
            if (e.target.value && parseFloat(e.target.value) <= 4) {
              setRequireLunch("")
            }
          }}
        />
        <p className="text-xs text-muted-foreground">
          Note: Lunch option is only available for meetings longer than 4 hours
        </p>
      </div>

      {/* WATER */}
      <div className="space-y-2">
        <Label htmlFor="water">WATER</Label>
        <Select value={requireWater} onValueChange={setRequireWater}>
          <SelectTrigger id="water">
            <SelectValue placeholder="-Select If You Require Water-" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="YES">YES</SelectItem>
            <SelectItem value="NO">NO</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* SNACK */}
      <div className="space-y-2">
        <Label htmlFor="snack">SNACK</Label>
        <Select value={requireSnack} onValueChange={setRequireSnack}>
          <SelectTrigger id="snack">
            <SelectValue placeholder="-Select If You Require Snack-" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="YES">YES</SelectItem>
            <SelectItem value="NO">NO</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* CHOCOLATE */}
      <div className="space-y-2">
        <Label htmlFor="chocolate">CHOCOLATE</Label>
        <Select value={requireChocolate} onValueChange={setRequireChocolate}>
          <SelectTrigger id="chocolate">
            <SelectValue placeholder="-Select If You Require Chocolate-" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="YES">YES</SelectItem>
            <SelectItem value="NO">NO</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* LUNCH */}
      <div className="space-y-2">
        <Label htmlFor="lunch">LUNCH</Label>
        <Select 
          value={requireLunch} 
          onValueChange={setRequireLunch}
          disabled={!isLunchAvailable}
        >
          <SelectTrigger id="lunch">
            <SelectValue placeholder={
              isLunchAvailable 
                ? "-Select If You Require Lunch-" 
                : "Not available (duration must be > 4 hours)"
            } />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="YES">YES</SelectItem>
            <SelectItem value="NO">NO</SelectItem>
          </SelectContent>
        </Select>
        {!isLunchAvailable && durationHours && (
          <p className="text-xs text-amber-600">
            Lunch is only available for meetings longer than 4 hours. Current duration: {durationHours} hour(s)
          </p>
        )}
      </div>

      {/* Enter Meeting Purpose Here */}
      <div className="space-y-2">
        <Label htmlFor="purpose">Enter Meeting Purpose Here</Label>
        <Textarea
          id="purpose"
          placeholder="Enter Meeting Purpose Here"
          value={meetingPurpose}
          onChange={(e) => setMeetingPurpose(e.target.value)}
          rows={4}
        />
      </div>

      {/* Submit Button */}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Submitting..." : editMode ? "Update Meeting" : "Submit"}
      </Button>
    </form>
  )
}
