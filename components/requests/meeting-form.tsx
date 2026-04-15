"use client"

import type React from "react"

import { useState, useEffect, useMemo, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"

interface MeetingFormProps {
  onSuccessRedirect?: string
  editMode?: boolean
  meetingId?: string
}

export function MeetingForm({ onSuccessRedirect, editMode = false, meetingId }: MeetingFormProps) {
  const router = useRouter()
  const { toast } = useToast()
  const { user } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loadingMeeting, setLoadingMeeting] = useState(editMode)
  const [meetingTitle, setMeetingTitle] = useState("")
  const [meetingType, setMeetingType] = useState("")
  const [duration, setDuration] = useState("")
  const [selectedLocationId, setSelectedLocationId] = useState("")
  const [meetingDate, setMeetingDate] = useState("")
  const [meetingTime, setMeetingTime] = useState("")
  const [attendeeNames, setAttendeeNames] = useState("")
  const [attendeeCount, setAttendeeCount] = useState("")
  const [estimatedCost, setEstimatedCost] = useState("")
  const [agenda, setAgenda] = useState("")
  const [specialRequirements, setSpecialRequirements] = useState("")

  // Custom input states
  const [useCustomLocation, setUseCustomLocation] = useState(false)
  const [customLocationName, setCustomLocationName] = useState("")
  const [useCustomMeetingType, setUseCustomMeetingType] = useState(false)
  const [customMeetingType, setCustomMeetingType] = useState("")
  const [useCustomDuration, setUseCustomDuration] = useState(false)
  const [customDuration, setCustomDuration] = useState("")

  const [locations, setLocations] = useState<Array<{ id: number; name: string; region: string }>>([])
  const [meetingTypes, setMeetingTypes] = useState<Array<{ id: number; name: string }>>([])
  const [loadingLocations, setLoadingLocations] = useState(true)
  const [loadingMeetingTypes, setLoadingMeetingTypes] = useState(true)

  const fetchLookupData = useCallback(async () => {
    try {
      const [locationsResponse, meetingTypesResponse] = await Promise.all([
        fetch("/api/lookup/locations"),
        fetch("/api/lookup/meeting-types"),
      ])

      if (locationsResponse.ok) {
        const locData = await locationsResponse.json()
        console.log("[MeetingForm] Fetched locations:", locData)
        setLocations(Array.isArray(locData) ? locData : [])
      } else {
        console.error("[MeetingForm] Failed to fetch locations:", locationsResponse.status)
      }
      
      if (meetingTypesResponse.ok) {
        const typeData = await meetingTypesResponse.json()
        console.log("[MeetingForm] Fetched meeting types:", typeData)
        setMeetingTypes(Array.isArray(typeData) ? typeData : [])
      } else {
        console.error("[MeetingForm] Failed to fetch meeting types:", meetingTypesResponse.status)
      }
    } catch (error) {
      console.error("[v0] Error fetching lookup data:", error)
      toast({
        title: "Warning",
        description: "Unable to load some dropdown options",
        variant: "destructive",
      })
    } finally {
      setLoadingLocations(false)
      setLoadingMeetingTypes(false)
    }
  }, [toast])

  useEffect(() => {
    fetchLookupData()
  }, [fetchLookupData])

  // Load existing meeting data in edit mode
  useEffect(() => {
    if (!editMode || !meetingId || !user) return

    const loadMeetingData = async () => {
      try {
        setLoadingMeeting(true)
        const response = await fetch(`/api/marketing/meetings/${meetingId}`)
        const result = await response.json()

        if (!result.success) {
          throw new Error(result.error || "Failed to load meeting")
        }

        const meeting = result.data

        // Permission check
        if (!["admin", "marketing-head", "marketing-head-office", "director"].includes(user.role_name) && meeting.requested_by !== user.id) {
          toast({
            title: "Access Denied",
            description: "You can only edit your own meetings",
            variant: "destructive",
          })
          router.push("/dashboard/marketing/meetings")
          return
        }

        // Pre-populate fields
        setMeetingTitle(meeting.title || "")
        
        // Handle meeting date and time
        if (meeting.meeting_date) {
          const meetingDateTime = new Date(meeting.meeting_date)
          const dateStr = meetingDateTime.toISOString().split('T')[0]
          const timeStr = meetingDateTime.toTimeString().slice(0, 5)
          setMeetingDate(dateStr)
          setMeetingTime(timeStr)
        }
        
        // Handle attendees (array to string)
        if (meeting.attendees && Array.isArray(meeting.attendees)) {
          setAttendeeNames(meeting.attendees.join('\n'))
        }
        
        setAttendeeCount(meeting.attendee_count?.toString() || "")
        setEstimatedCost(meeting.estimated_cost?.toString() || "")
        setAgenda(meeting.agenda || "")
        setSpecialRequirements(meeting.special_requirements || "")

        // Handle location
        if (meeting.location_id) {
          setSelectedLocationId(meeting.location_id.toString())
          setUseCustomLocation(false)
        } else if (meeting.custom_location) {
          setCustomLocationName(meeting.custom_location)
          setUseCustomLocation(true)
        }

        // Handle meeting type
        if (meeting.meeting_type_id) {
          setMeetingType(meeting.meeting_type_id.toString())
          setUseCustomMeetingType(false)
        } else if (meeting.custom_meeting_type) {
          setCustomMeetingType(meeting.custom_meeting_type)
          setUseCustomMeetingType(true)
        }

        // Handle duration
        if (meeting.duration_hours) {
          const durationStr = meeting.duration_hours.toString()
          // Check if it's a preset value
          if (["0.5", "1", "1.5", "2", "3"].includes(durationStr)) {
            setDuration(durationStr)
            setUseCustomDuration(false)
          } else {
            setCustomDuration(durationStr)
            setUseCustomDuration(true)
          }
        }

      } catch (error: any) {
        console.error("Error loading meeting:", error)
        toast({
          title: "Error",
          description: error.message || "Failed to load meeting details",
          variant: "destructive",
        })
        router.push("/dashboard/marketing/meetings")
      } finally {
        setLoadingMeeting(false)
      }
    }

    loadMeetingData()
  }, [editMode, meetingId, user, router, toast])

  const selectedLocationName = useMemo(() => {
    if (useCustomLocation) {
      return customLocationName.trim()
    }
    const match = locations.find((loc) => loc.id.toString() === selectedLocationId)
    return match ? match.name : ""
  }, [customLocationName, locations, selectedLocationId, useCustomLocation])

  const selectedMeetingTypeName = useMemo(() => {
    if (useCustomMeetingType) {
      return customMeetingType.trim()
    }
    const match = meetingTypes.find((type) => type.id.toString() === meetingType)
    return match ? match.name : ""
  }, [customMeetingType, meetingTypes, meetingType, useCustomMeetingType])

  const selectedDurationLabel = useMemo(() => {
    if (useCustomDuration) {
      return customDuration.trim()
    }
    if (!duration) return ""
    const preset: Record<string, string> = {
      "0.5": "30 minutes",
      "1": "1 hour",
      "1.5": "1.5 hours",
      "2": "2 hours",
      "3": "3 hours",
    }
    return preset[duration] ?? `${duration} hours`
  }, [customDuration, duration, useCustomDuration])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!user?.id) {
      toast({
        title: "Authentication Required",
        description: "You must be logged in to submit a meeting request.",
        variant: "destructive",
      })
      return
    }

    if (!meetingTitle.trim()) {
      toast({
        title: "Meeting Title Required",
        description: "Please provide a meeting title before submitting.",
        variant: "destructive",
      })
      return
    }

    if (!meetingDate || !meetingTime) {
      toast({
        title: "Date & Time Required",
        description: "Please select both a meeting date and time.",
        variant: "destructive",
      })
      return
    }

    if (!selectedLocationName) {
      toast({
        title: "Location Required",
        description: "Please choose or enter a meeting location.",
        variant: "destructive",
      })
      return
    }

    const meetingDateTime = new Date(`${meetingDate}T${meetingTime}`)
    if (Number.isNaN(meetingDateTime.getTime())) {
      toast({
        title: "Invalid Date",
        description: "Please provide a valid meeting date and time.",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    const attendeesList = attendeeNames
      .split(/[\n,]/)
      .map((name) => name.trim())
      .filter(Boolean)

    const descriptionSections = [
      selectedMeetingTypeName ? `Meeting Type: ${selectedMeetingTypeName}` : null,
      selectedDurationLabel ? `Expected Duration: ${selectedDurationLabel}` : null,
      attendeeCount ? `Estimated Attendee Count: ${attendeeCount}` : null,
      estimatedCost ? `Estimated Cost (GHS): ${estimatedCost}` : null,
      agenda ? `Agenda:\n${agenda}` : null,
      specialRequirements ? `Special Requirements:\n${specialRequirements}` : null,
    ].filter(Boolean)

    // Build payload matching the database schema
    const payload: any = {
      title: meetingTitle.trim(),
      description: descriptionSections.join("\n\n") || null,
      meeting_date: meetingDateTime.toISOString(),
      requested_by: user.id,
      // Location handling
      location_id: useCustomLocation ? null : (selectedLocationId ? parseInt(selectedLocationId) : null),
      custom_location: useCustomLocation ? customLocationName.trim() : null,
      location: selectedLocationName || null, // Keep for backward compatibility
      // Meeting type
      meeting_type_id: useCustomMeetingType ? null : (meetingType ? parseInt(meetingType) : null),
      custom_meeting_type: useCustomMeetingType ? customMeetingType.trim() : null,
      // Duration
      duration_hours: useCustomDuration 
        ? (customDuration ? parseFloat(customDuration) : null)
        : (duration ? parseFloat(duration) : null),
      // Attendees
      attendees: attendeesList.length ? attendeesList : null,
      attendee_count: attendeeCount ? parseInt(attendeeCount) : null,
      // Additional details
      estimated_cost: estimatedCost ? parseFloat(estimatedCost) : null,
      agenda: agenda.trim() || null,
      special_requirements: specialRequirements.trim() || null,
    }

    // Only add request_number for new requests
    if (!editMode) {
      payload.request_number = `MTG-${new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14)}-${Math.floor(Math.random() * 1000).toString().padStart(3, "0")}`
      payload.status = "pending"
    }

    try {
      const url = editMode ? `/api/marketing/meetings/${meetingId}` : "/api/meeting-requests"
      const method = editMode ? "PATCH" : "POST"

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}))
        throw new Error(errorBody?.error || `Unable to ${editMode ? 'update' : 'submit'} meeting request`)
      }

      toast({
        title: editMode ? "Meeting Updated" : "Request Submitted",
        description: editMode 
          ? "Your meeting has been updated successfully."
          : "Your meeting request has been submitted for approval.",
      })

      router.push(onSuccessRedirect || "/dashboard/marketing/meetings")
      router.refresh()
    } catch (error: any) {
      console.error(`[v0] Meeting request ${editMode ? 'update' : 'submission'} failed:`, error)
      toast({
        title: editMode ? "Update Failed" : "Submission Failed",
        description: error?.message || `We couldn't ${editMode ? 'update' : 'submit'} your meeting request. Please try again.`,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Show loading state while meeting data is loading in edit mode
  if (loadingMeeting) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading meeting details...</p>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="meeting-title">Meeting Title *</Label>
          <Input
            id="meeting-title"
            placeholder="e.g., Client Strategy Session"
            value={meetingTitle}
            onChange={(e) => setMeetingTitle(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="meeting-type">Meeting Type *</Label>
            <button
              type="button"
              onClick={() => setUseCustomMeetingType(!useCustomMeetingType)}
              className="text-xs text-blue-600 hover:underline"
            >
              {useCustomMeetingType ? "Select from list" : "Enter custom"}
            </button>
          </div>
          {useCustomMeetingType ? (
            <Input
              id="meeting-type"
              type="text"
              placeholder="Enter custom meeting type"
              value={customMeetingType}
              onChange={(e) => setCustomMeetingType(e.target.value)}
              required
            />
          ) : (
            <Select value={meetingType} onValueChange={setMeetingType} disabled={loadingMeetingTypes} required={!useCustomMeetingType}>
              <SelectTrigger id="meeting-type">
                <SelectValue placeholder={loadingMeetingTypes ? "Loading..." : "Select meeting type"} />
              </SelectTrigger>
              <SelectContent>
                {meetingTypes.length === 0 && !loadingMeetingTypes && (
                  <div className="p-2 text-sm text-muted-foreground">No meeting types available</div>
                )}
                {meetingTypes.map((type) => (
                  <SelectItem key={type.id} value={type.id.toString()}>
                    {type.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <p className="text-xs text-muted-foreground">
            {useCustomMeetingType ? "Enter a new meeting type" : "Select from existing types or click 'Enter custom'"}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="meeting-date">Meeting Date *</Label>
          <Input id="meeting-date" type="date" value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} required />
        </div>

        <div className="space-y-2">
          <Label htmlFor="meeting-time">Meeting Time *</Label>
          <Input id="meeting-time" type="time" value={meetingTime} onChange={(e) => setMeetingTime(e.target.value)} required />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="location">Location *</Label>
            <button
              type="button"
              onClick={() => setUseCustomLocation(!useCustomLocation)}
              className="text-xs text-blue-600 hover:underline"
            >
              {useCustomLocation ? "Select from list" : "Enter custom"}
            </button>
          </div>
          {useCustomLocation ? (
            <Input
              id="location"
              type="text"
              placeholder="Enter custom location"
              value={customLocationName}
              onChange={(e) => setCustomLocationName(e.target.value)}
              required
            />
          ) : (
            <Select
              value={selectedLocationId}
              onValueChange={setSelectedLocationId}
              disabled={loadingLocations}
              required={!useCustomLocation}
            >
              <SelectTrigger id="location">
                <SelectValue placeholder={loadingLocations ? "Loading..." : "Select location"} />
              </SelectTrigger>
              <SelectContent>
                {locations.length === 0 && !loadingLocations && (
                  <div className="p-2 text-sm text-muted-foreground">No locations available</div>
                )}
                {locations.map((loc) => (
                  <SelectItem key={loc.id} value={loc.id.toString()}>
                    {loc.name} {loc.region && `(${loc.region})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <p className="text-xs text-muted-foreground">
            {useCustomLocation ? "Enter a new location name" : "Select from existing locations or click 'Enter custom'"}
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="duration">Expected Duration (hours) *</Label>
            <button
              type="button"
              onClick={() => setUseCustomDuration(!useCustomDuration)}
              className="text-xs text-blue-600 hover:underline"
            >
              {useCustomDuration ? "Select from list" : "Enter custom"}
            </button>
          </div>
          {useCustomDuration ? (
            <Input
              id="duration"
              type="text"
              placeholder="Enter custom duration (e.g., 2.5 hours)"
              value={customDuration}
              onChange={(e) => setCustomDuration(e.target.value)}
              required
            />
          ) : (
            <Select value={duration} onValueChange={setDuration} required={!useCustomDuration}>
              <SelectTrigger id="duration">
                <SelectValue placeholder="Select duration" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0.5">30 minutes</SelectItem>
                <SelectItem value="1">1 hour</SelectItem>
                <SelectItem value="1.5">1.5 hours</SelectItem>
                <SelectItem value="2">2 hours</SelectItem>
                <SelectItem value="3">3 hours</SelectItem>
              </SelectContent>
            </Select>
          )}
          <p className="text-xs text-muted-foreground">
            {useCustomDuration ? "Enter a custom duration" : "Select from existing durations or click 'Enter custom'"}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="attendees">Estimated Number of Attendees</Label>
          <Input
            id="attendees"
            type="number"
            placeholder="e.g., 5"
            value={attendeeCount}
            onChange={(e) => setAttendeeCount(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="estimated-cost">Estimated Cost (GHS)</Label>
          <Input
            id="estimated-cost"
            type="number"
            placeholder="e.g., 1200"
            value={estimatedCost}
            onChange={(e) => setEstimatedCost(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="attendee-names">Attendee Names</Label>
        <Textarea
          id="attendee-names"
          placeholder="Enter attendee names separated by commas or new lines"
          rows={3}
          value={attendeeNames}
          onChange={(e) => setAttendeeNames(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">Optional, but helps the approvals team prepare attendance lists.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="meeting-purpose">Meeting Purpose/Agenda</Label>
        <Textarea
          id="meeting-purpose"
          placeholder="Describe the purpose of the meeting and key discussion points..."
          rows={4}
          value={agenda}
          onChange={(e) => setAgenda(e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="special-requirements">Special Requirements</Label>
        <Textarea
          id="special-requirements"
          placeholder="Any special arrangements needed (refreshments, equipment, materials, etc.)..."
          rows={3}
          value={specialRequirements}
          onChange={(e) => setSpecialRequirements(e.target.value)}
        />
      </div>

      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={loadingMeeting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting || loadingMeeting}>
          {isSubmitting 
            ? (editMode ? "Updating..." : "Submitting...") 
            : (editMode ? "Update Meeting" : "Submit Request")}
        </Button>
      </div>
    </form>
  )
}
