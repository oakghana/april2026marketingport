"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ArrowLeft, Edit, Download, Printer, Trash2, Calendar, MapPin, Users, Clock, Loader2, UserPlus, UserMinus, Filter, Search, ChevronLeft, ChevronRight } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"
import { format } from "date-fns"
import { 
  generateMeetingRequestPDF, 
  openPDFInNewWindow, 
  type MeetingRequestData 
} from "@/lib/pdf-templates"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { normalizeRoleName } from "@/lib/roles"

interface MeetingDetails {
  id: string
  request_number?: string
  title: string
  description?: string | null
  meeting_date?: string | null
  location?: string | null
  location_id?: number | null
  custom_location?: string | null
  meeting_type_id?: number | null
  custom_meeting_type?: string | null
  duration_hours?: number | null
  attendees?: string[] | null
  attendee_count?: number | null
  estimated_cost?: number | null
  agenda?: string | null
  special_requirements?: string | null
  department_id?: number | null
  custom_department?: string | null
  rank_id?: number | null
  require_water?: boolean
  require_snack?: boolean
  require_chocolate?: boolean
  require_lunch?: boolean
  department?: string | null
  status: string
  hod_approved?: boolean | null
  hod_approval_date?: string | null
  requested_by?: string
  created_at: string
  updated_at?: string
  requester?: {
    full_name?: string
    email?: string
    staff_number?: string
  }
  location_data?: {
    name?: string
    region?: string
  }
  meeting_type_data?: {
    name?: string
  }
  department_data?: {
    id?: number
    name?: string
  }
  rank_data?: {
    id?: number
    name?: string
  }
}

interface PageProps {
  params: Promise<{ id: string }>
}

interface MarketingStaff {
  user_id: string
  user_name: string
  email: string
  role: string
  location: string
}

interface Assignment {
  id: number
  assigned_to: string
  notes: string | null
  created_at: string
  assigned_to_user?: {
    id: string
    full_name: string
    email: string
    phone?: string
  }
  assigned_by_user?: {
    id: string
    full_name: string
    email: string
  }
}

export default function MeetingDetailsPage({ params }: PageProps) {
  const router = useRouter()
  const { toast } = useToast()
  const { user } = useAuth()
  const [meetingId, setMeetingId] = useState<string | null>(null)
  const [meeting, setMeeting] = useState<MeetingDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Assignment state
  const [showAssignDialog, setShowAssignDialog] = useState(false)
  const [marketingStaff, setMarketingStaff] = useState<MarketingStaff[]>([])
  const [selectedStaff, setSelectedStaff] = useState<string>("")
  const [assignmentNotes, setAssignmentNotes] = useState("")
  const [assigning, setAssigning] = useState(false)
  const [currentAssignment, setCurrentAssignment] = useState<Assignment | null>(null)
  const [locations, setLocations] = useState<Array<{ id: number; name: string; region?: string }>>([])
  const [selectedLocationId, setSelectedLocationId] = useState<string>("")
  
  // Search and pagination state
  const [searchQuery, setSearchQuery] = useState("")
  const [searchInputValue, setSearchInputValue] = useState("")
  const [staffOffset, setStaffOffset] = useState(0)
  const [staffLimit] = useState(20)
  const [totalStaff, setTotalStaff] = useState(0)
  const [hasMoreStaff, setHasMoreStaff] = useState(false)
  const [loadingStaff, setLoadingStaff] = useState(false)

  const normalizedRole = normalizeRoleName(user?.role_name)
  const normalizedLocationType = (user?.location_type || "")
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
  const isHeadOfficeLocation = normalizedLocationType.includes("head") && normalizedLocationType.includes("office")
  const isHeadOfficeMarketingHead =
    normalizedRole.startsWith("marketing-head") && isHeadOfficeLocation
  const canManageAssignments = isHeadOfficeMarketingHead || ["admin", "director"].includes(normalizedRole)

  useEffect(() => {
    params.then((p) => setMeetingId(p.id))
  }, [params])

  useEffect(() => {
    if (meetingId) {
      fetchMeetingDetails()
      fetchCurrentAssignment()
    }
  }, [meetingId])

  const fetchMeetingDetails = async () => {
    if (!meetingId) {
      console.log("[Meeting Details] Meeting ID is null, skipping fetch")
      return
    }

    try {
      setLoading(true)
      setError(null)
      console.log("[Meeting Details] Fetching meeting details for ID:", meetingId)
      const response = await fetch(`/api/marketing/meetings/${meetingId}`)
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error("[Meeting Details] HTTP error:", response.status, errorText)
        throw new Error(`Failed to load meeting (${response.status})`)
      }

      const result = await response.json()
      console.log("[Meeting Details] API Response:", { success: result.success, hasData: !!result.data })

      if (!result.success || !result.data) {
        throw new Error(result.error || "Meeting not found")
      }

      console.log("[Meeting Details] Meeting loaded:", result.data.title)
      setMeeting(result.data)
    } catch (err: any) {
      console.error("[Meeting Details] Error fetching meeting:", err)
      setError(err.message || "Failed to load meeting details")
      toast({
        title: "Error Loading Meeting",
        description: err.message || "Failed to load meeting details",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchCurrentAssignment = async () => {
    if (!meetingId) return

    try {
      const response = await fetch(`/api/meeting-requests/${meetingId}/assign`)
      if (response.ok) {
        const result = await response.json()
        if (result.success && result.data) {
          setCurrentAssignment(result.data)
        }
      }
    } catch (error) {
      console.error("Error fetching assignment:", error)
    }
  }

  const fetchLocations = async () => {
    try {
      const res = await fetch("/api/lookup/locations")
      const json = await res.json()
      const list = json.locations || json.data || []
      setLocations(list)
    } catch (e) {
      console.error("Failed to load locations", e)
    }
  }

  const fetchMarketingStaff = async (locId?: string, resetOffset = false) => {
    try {
      setLoadingStaff(true)
      const currentOffset = resetOffset ? 0 : staffOffset
      if (resetOffset) setStaffOffset(0)
      
      let url = "/api/marketing/team-members"
      const params = new URLSearchParams()
      
      const effectiveLoc = locId ?? selectedLocationId
      if (effectiveLoc && effectiveLoc !== "all") {
        params.append("location_id", effectiveLoc)
      }
      
      if (searchQuery.trim()) {
        params.append("search", searchQuery.trim())
      }
      
      params.append("limit", String(staffLimit))
      params.append("offset", String(currentOffset))
      
      if (params.toString()) {
        url += `?${params.toString()}`
      }
      
      const response = await fetch(url)
      const result = await response.json()

      if (result.success && Array.isArray(result.data)) {
        const mapped: MarketingStaff[] = result.data.map((m: any) => ({
          user_id: String(m.profile_id || m.user_id || m.id),
          user_name: m.user_name || m.full_name || m.email,
          email: m.email || "",
          role: m.role || m.role_display_name || "",
          location: m.location || "",
        }))
        setMarketingStaff(mapped)
        setTotalStaff(result.total || 0)
        setHasMoreStaff(result.hasMore || false)
      } else {
        setMarketingStaff([])
        setTotalStaff(0)
        setHasMoreStaff(false)
      }
    } catch (error) {
      console.error("Error fetching marketing staff:", error)
      toast({
        title: "Error",
        description: "Failed to load marketing staff",
        variant: "destructive"
      })
    } finally {
      setLoadingStaff(false)
    }
  }

  const handleAssignClick = () => {
    if (!canManageAssignments) {
      toast({
        title: "Access denied",
        description: "Only Head Office marketing heads, directors, or admins can assign meeting requests.",
        variant: "destructive",
      })
      return
    }

    // Prefill location with meeting location when available
    if (meeting?.location_id) {
      setSelectedLocationId(String(meeting.location_id))
    }
    // Reset search and pagination
    setSearchQuery("")
    setSearchInputValue("")
    setStaffOffset(0)
    fetchLocations()
    fetchMarketingStaff(meeting?.location_id ? String(meeting.location_id) : undefined, true)
    setShowAssignDialog(true)
  }

  const handleSearch = () => {
    setSearchQuery(searchInputValue)
    setStaffOffset(0)
    fetchMarketingStaff(undefined, true)
  }

  const handleClearSearch = () => {
    setSearchQuery("")
    setSearchInputValue("")
    setStaffOffset(0)
    fetchMarketingStaff(undefined, true)
  }

  const handleNextPage = () => {
    const newOffset = staffOffset + staffLimit
    setStaffOffset(newOffset)
    fetchMarketingStaff()
  }

  const handlePrevPage = () => {
    const newOffset = Math.max(0, staffOffset - staffLimit)
    setStaffOffset(newOffset)
    fetchMarketingStaff()
  }

  // Re-fetch staff whenever selected location changes (while dialog open)
  useEffect(() => {
    if (showAssignDialog) {
      setStaffOffset(0)
      fetchMarketingStaff(undefined, true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLocationId])

  // Refetch when search query or offset changes
  useEffect(() => {
    if (showAssignDialog && searchQuery !== undefined) {
      fetchMarketingStaff()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, staffOffset])

  const handleAssign = async () => {
    if (!selectedStaff) {
      toast({
        title: "No Selection",
        description: "Please select a staff member to assign",
        variant: "destructive"
      })
      return
    }

    try {
      setAssigning(true)
      const response = await fetch(`/api/meeting-requests/${meetingId}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assigned_to: selectedStaff,
          notes: assignmentNotes.trim() || null
        })
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to assign request")
      }

      toast({
        title: "Request Assigned",
        description: result.message || "Successfully assigned to staff member"
      })

      setShowAssignDialog(false)
      setSelectedStaff("")
      setAssignmentNotes("")
      await fetchCurrentAssignment()
      await fetchMeetingDetails()
    } catch (error: any) {
      toast({
        title: "Assignment Failed",
        description: error.message || "Could not assign request",
        variant: "destructive"
      })
    } finally {
      setAssigning(false)
    }
  }

  const handleUnassign = async () => {
    if (!window.confirm("Are you sure you want to unassign this request?")) return

    try {
      const response = await fetch(`/api/meeting-requests/${meetingId}/assign`, {
        method: "DELETE"
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to unassign request")
      }

      toast({
        title: "Request Unassigned",
        description: "Successfully unassigned request"
      })

      setCurrentAssignment(null)
      await fetchMeetingDetails()
    } catch (error: any) {
      toast({
        title: "Unassign Failed",
        description: error.message || "Could not unassign request",
        variant: "destructive"
      })
    }
  }

  const canEdit = () => {
    if (!meeting || !user) return false
    if (meeting.hod_approved) return false
    if (["admin", "marketing-head", "marketing-head-office", "director"].includes(user.role_name)) return true
    return meeting.requested_by === user.id && meeting.status === "pending"
  }

  const canDelete = () => {
    if (!meeting || !user) return false
    if (meeting.hod_approved) return false
    if (["admin", "marketing-head", "marketing-head-office", "director"].includes(user.role_name)) return true
    return meeting.requested_by === user.id
  }

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this meeting?")) return

    try {
      const response = await fetch(`/api/marketing/meetings/${meetingId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Failed to delete meeting")
      }

      toast({
        title: "Meeting Deleted",
        description: "The meeting has been removed from your schedule.",
      })
      router.push("/dashboard/marketing/meetings")
    } catch (err: any) {
      toast({
        title: "Delete Failed",
        description: err.message || "Could not delete meeting",
        variant: "destructive",
      })
    }
  }

  const handleDownloadPDF = (mode: "print" | "download") => {
    if (!meeting) return

    try {
      // Find department name
      const departmentName = meeting.department_data?.name || meeting.department || "Department"

      const pdfData: MeetingRequestData = {
        id: meeting.id,
        requestNumber: meeting.request_number,
        department: meeting.custom_department || departmentName,
        meetingDate: meeting.meeting_date || new Date().toISOString(),
        meetingTime: meeting.meeting_date ? 
          new Date(meeting.meeting_date).toLocaleTimeString("en-US", { 
            hour: "2-digit", 
            minute: "2-digit", 
            hour12: false 
          }) : undefined,
        requireWater: meeting.require_water || false,
        requireSnack: meeting.require_snack || false,
        requireLunch: meeting.require_lunch || false,
        requireChocolate: meeting.require_chocolate || false,
        numberOfPeople: meeting.attendee_count || 0,
        durationHours: meeting.duration_hours || undefined,
        purpose: meeting.agenda || meeting.title || undefined,
        title: meeting.title || undefined,
        agenda: meeting.agenda || undefined,
        status: meeting.status,
        createdAt: meeting.created_at,
      }

      const htmlContent = generateMeetingRequestPDF(pdfData)
      openPDFInNewWindow(htmlContent, { autoPrint: mode === "print" })

      toast({
        title: "PDF Generated",
        description: "Meeting request PDF opened in new window",
      })
    } catch (error: any) {
      console.error("Error generating PDF:", error)
      toast({
        title: "PDF Generation Failed",
        description: error.message || "Could not generate PDF",
        variant: "destructive",
      })
    }
  }

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return "Not specified"
    try {
      return format(new Date(dateString), "PPP 'at' p")
    } catch {
      return dateString
    }
  }

  const formatCurrency = (amount: number | null | undefined) => {
    if (!amount) return "Not specified"
    return new Intl.NumberFormat("en-GH", {
      style: "currency",
      currency: "GHS",
    }).format(amount)
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pending: "secondary",
      "hod-approved": "default",
      scheduled: "default",
      completed: "outline",
      cancelled: "destructive",
      rejected: "destructive",
    }
    return (
      <Badge variant={variants[status] || "secondary"}>
        {status === "hod-approved" ? "HOD Approved" : status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading meeting details...</p>
        </div>
      </div>
    )
  }

  if (error || !meeting) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-destructive mb-4">{error || "Meeting not found"}</p>
          <Link href="/dashboard/marketing/meetings">
            <Button>Back to Meetings</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/marketing/meetings">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-foreground">{meeting.title}</h1>
            <p className="text-muted-foreground">
              Meeting ID: {meeting.request_number || meeting.id}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Action buttons: View, Print, Download, Edit */}
          <div className="flex items-center gap-2 border-r pr-2">
            <span className="text-xs text-muted-foreground font-semibold">ACTIONS:</span>
            <Button variant="outline" size="sm" onClick={() => handleDownloadPDF("print")}>
              <Printer className="mr-1 h-3 w-3" />
              Print
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleDownloadPDF("download")}>
              <Download className="mr-1 h-3 w-3" />
              Download
            </Button>
          </div>
          {canEdit() && (
            <Link href={`/dashboard/marketing/meetings/${meeting.id}/edit`}>
              <Button variant="secondary" size="sm">
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </Button>
            </Link>
          )}
          {/* Assignment buttons available to marketing heads at head office, admins, directors */}
          {canManageAssignments && (
            <>
              {currentAssignment ? (
                <Button variant="outline" size="sm" onClick={handleUnassign}>
                  <UserMinus className="mr-2 h-4 w-4" />
                  Unassign
                </Button>
              ) : (
                <Button variant="default" size="sm" onClick={handleAssignClick}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Assign
                </Button>
              )}
            </>
          )}
          {canDelete() && (
            <Button variant="destructive" size="sm" onClick={handleDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Meeting Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span className="font-medium">Date & Time</span>
                </div>
                <p className="text-foreground">{formatDate(meeting.meeting_date)}</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span className="font-medium">Duration</span>
                </div>
                <p className="text-foreground">
                  {meeting.duration_hours ? `${meeting.duration_hours} hours` : "Not specified"}
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span className="font-medium">Location</span>
                </div>
                <p className="text-foreground">
                  {meeting.location_data?.name ||
                    meeting.custom_location ||
                    meeting.location ||
                    "Not specified"}
                  {meeting.location_data?.region && (
                    <span className="text-sm text-muted-foreground"> ({meeting.location_data.region})</span>
                  )}
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span className="font-medium">Status</span>
                </div>
                {getStatusBadge(meeting.status)}
              </div>
            </div>

            {meeting.meeting_type_data?.name || meeting.custom_meeting_type ? (
              <div className="space-y-2">
                <h3 className="font-semibold">Meeting Type</h3>
                <p className="text-foreground">
                  {meeting.meeting_type_data?.name || meeting.custom_meeting_type}
                </p>
              </div>
            ) : null}

            {meeting.estimated_cost ? (
              <div className="space-y-2">
                <h3 className="font-semibold">Estimated Cost</h3>
                <p className="text-foreground">{formatCurrency(meeting.estimated_cost)}</p>
              </div>
            ) : null}

            {meeting.description && (
              <div className="space-y-2">
                <h3 className="font-semibold">Description</h3>
                <p className="text-foreground whitespace-pre-wrap">{meeting.description}</p>
              </div>
            )}

            {meeting.agenda && (
              <div className="space-y-2">
                <h3 className="font-semibold">Agenda</h3>
                <p className="text-foreground whitespace-pre-wrap">{meeting.agenda}</p>
              </div>
            )}

            {meeting.special_requirements && (
              <div className="space-y-2">
                <h3 className="font-semibold">Special Requirements</h3>
                <p className="text-foreground whitespace-pre-wrap">{meeting.special_requirements}</p>
              </div>
            )}

            {meeting.hod_approved && (
              <div className="rounded-lg bg-green-50 dark:bg-green-900/20 p-4">
                <h3 className="font-semibold text-green-900 dark:text-green-100 mb-2">
                  HOD Approval
                </h3>
                <p className="text-sm text-green-800 dark:text-green-200">
                  Approved on {formatDate(meeting.hod_approval_date)}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          {meeting.attendees && meeting.attendees.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Attendees</CardTitle>
                <CardDescription>
                  {meeting.attendees.length} {meeting.attendees.length === 1 ? "person" : "people"}
                  {meeting.attendee_count && meeting.attendee_count !== meeting.attendees.length && (
                    <span> (Est. {meeting.attendee_count} total)</span>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {meeting.attendees.map((attendee, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-sm font-medium text-primary">
                          {attendee
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()}
                        </span>
                      </div>
                      <span className="text-sm text-foreground">{attendee}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Meeting Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {currentAssignment && (
                <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 p-3 mb-3">
                  <div className="flex items-center gap-2 mb-2">
                    <UserPlus className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    <span className="font-semibold text-blue-900 dark:text-blue-100">
                      Assigned To
                    </span>
                  </div>
                  <p className="font-medium text-blue-800 dark:text-blue-200">
                    {currentAssignment.assigned_to_user?.full_name || 'Unknown'}
                  </p>
                  <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                    {currentAssignment.assigned_to_user?.email || ''}
                  </p>
                  {currentAssignment.notes && (
                    <p className="text-xs text-blue-700 dark:text-blue-300 mt-2 italic">
                      Note: {currentAssignment.notes}
                    </p>
                  )}
                  <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                    Assigned on {formatDate(currentAssignment.created_at)}
                  </p>
                </div>
              )}
              {meeting.requester?.full_name && (
                <div>
                  <span className="text-muted-foreground">Requested By:</span>
                  <p className="font-medium text-foreground">{meeting.requester.full_name}</p>
                  {meeting.requester.staff_number && (
                    <p className="text-xs text-muted-foreground">
                      Staff No: {meeting.requester.staff_number}
                    </p>
                  )}
                </div>
              )}
              <div>
                <span className="text-muted-foreground">Created Date:</span>
                <p className="font-medium text-foreground">{formatDate(meeting.created_at)}</p>
              </div>
              {meeting.updated_at && meeting.updated_at !== meeting.created_at && (
                <div>
                  <span className="text-muted-foreground">Last Updated:</span>
                  <p className="font-medium text-foreground">{formatDate(meeting.updated_at)}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Assignment Dialog */}
      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Assign Meeting Request</DialogTitle>
            <DialogDescription>
              Select one marketing staff member to assign this meeting request to.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Head Office Location Filter */}
            {isHeadOfficeMarketingHead && (
              <div className="space-y-2">
                <Label className="flex items-center gap-2"><Filter className="h-4 w-4" /> Filter by Location</Label>
                <div className="flex items-center gap-2">
                  <Select
                    value={selectedLocationId || "all"}
                    onValueChange={(val) => setSelectedLocationId(val === "all" ? "all" : val)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="All locations" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All locations</SelectItem>
                      {locations.map((loc) => (
                        <SelectItem key={loc.id} value={String(loc.id)}>
                          {loc.name}{loc.region ? ` (${loc.region})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedLocationId && selectedLocationId !== "all" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => setSelectedLocationId("all")}
                      title="Clear location filter"
                    >
                      ✕
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Search Box */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Search className="h-4 w-4" /> Search Staff
              </Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Search by name or email..."
                  value={searchInputValue}
                  onChange={(e) => setSearchInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSearch()
                  }}
                />
                <Button
                  type="button"
                  variant="default"
                  onClick={handleSearch}
                  disabled={loadingStaff}
                >
                  {loadingStaff ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                </Button>
                {searchQuery && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClearSearch}
                  >
                    Clear
                  </Button>
                )}
              </div>
              {/* Pagination Info */}
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  Showing {marketingStaff.length > 0 ? staffOffset + 1 : 0} - {staffOffset + marketingStaff.length} of {totalStaff}
                </span>
                {totalStaff > staffLimit && (
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handlePrevPage}
                      disabled={staffOffset === 0 || loadingStaff}
                    >
                      <ChevronLeft className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleNextPage}
                      disabled={!hasMoreStaff || loadingStaff}
                    >
                      <ChevronRight className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Staff List with Radio Buttons */}
            <div className="space-y-3">
              <Label>Select Staff Member (Single Selection)</Label>
              {loadingStaff ? (
                <div className="flex items-center justify-center p-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : (
                <RadioGroup value={selectedStaff} onValueChange={setSelectedStaff}>
                  <div className="border rounded-lg divide-y max-h-96 overflow-y-auto">
                    {marketingStaff.length === 0 ? (
                      <div className="p-4 text-center text-muted-foreground">
                        {searchQuery ? "No staff found matching your search" : "No marketing staff available"}
                      </div>
                    ) : (
                      marketingStaff.map((staff) => (
                        <div
                          key={staff.user_id}
                          className="flex items-center space-x-3 p-3 hover:bg-accent/50 cursor-pointer"
                          onClick={() => setSelectedStaff(staff.user_id)}
                        >
                          <RadioGroupItem value={staff.user_id} id={staff.user_id} />
                          <Label
                            htmlFor={staff.user_id}
                            className="flex-1 cursor-pointer"
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium">{staff.user_name}</p>
                                <p className="text-sm text-muted-foreground">{staff.email}</p>
                              </div>
                              <div className="text-right">
                                <Badge variant="outline" className="text-xs">
                                  {staff.role}
                                </Badge>
                                {staff.location && (
                                  <p className="text-xs text-muted-foreground mt-1">
                                    {staff.location}
                                  </p>
                                )}
                              </div>
                            </div>
                          </Label>
                        </div>
                      ))
                    )}
                  </div>
                </RadioGroup>
              )}
              {/* Quick assign to Regional Manager of selected location */}
              {!loadingStaff && marketingStaff.some((s) => (s.role || "").toLowerCase().includes("regional")) && (
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      const regional = marketingStaff.find((s) => (s.role || "").toLowerCase().includes("regional"))
                      if (regional) setSelectedStaff(regional.user_id)
                    }}
                  >
                    Assign to Regional Manager
                  </Button>
                </div>
              )}
            </div>

            {/* Notes Field */}
            <div className="space-y-2">
              <Label htmlFor="notes">Assignment Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any special instructions or notes..."
                value={assignmentNotes}
                onChange={(e) => setAssignmentNotes(e.target.value)}
                rows={3}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowAssignDialog(false)
                  setSelectedStaff("")
                  setAssignmentNotes("")
                }}
                disabled={assigning}
              >
                Cancel
              </Button>
              <Button onClick={handleAssign} disabled={assigning || !selectedStaff}>
                {assigning ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Assigning...
                  </>
                ) : (
                  <>
                    <UserPlus className="mr-2 h-4 w-4" />
                    Assign Request
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
