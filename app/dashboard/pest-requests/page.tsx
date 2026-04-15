"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Search,
  Eye,
  Plus,
  CheckCircle2,
  Circle,
  Clock,
  UserPlus,
  CheckCircle,
  XCircle,
  FileText,
  Trash2,
  Pencil,
  Download,
  Edit,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"
import { generatePestControlPDF, openPDFInNewWindow } from "@/lib/pdf-templates"
import { ClaimButton } from "@/components/requests/ClaimButton"
import { isRegionalMarketingRole, normalizeRoleName } from "@/lib/roles"
import { canEditPestRequest } from "@/lib/request-permissions"

export default function PestRequestsPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [tab, setTab] = useState<"pending" | "dealt" | "estimates">("pending") // New tab state
  const [entriesPerPage, setEntriesPerPage] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [requests, setRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [teamMembers, setTeamMembers] = useState<any[]>([])
  const [draftEstimates, setDraftEstimates] = useState<any[]>([])
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<any>(null)
  const [selectedMember, setSelectedMember] = useState("")
  const [assignmentNotes, setAssignmentNotes] = useState("")
  const [assignmentPriority, setAssignmentPriority] = useState("medium")
  const [assigning, setAssigning] = useState(false)
  const { toast } = useToast()
  const { user } = useAuth()
  const router = useRouter()

  const normalizedRole = normalizeRoleName(user?.role_name)
  const roleForQueries = normalizedRole || user?.role_name || ""

  const moduleHeadRoles = new Set(["marketing-head", "marketing-head-office"])
  const generalHeadOfficeStaffRoles = new Set(["marketing-staff", "marketing-staff-ho"])
  const isModuleHead = moduleHeadRoles.has(normalizedRole)
  const isHeadOfficeStaff = isModuleHead || generalHeadOfficeStaffRoles.has(normalizedRole)

  // ONLY Head Office Marketing Module Head can assign tasks
  const canAssign = normalizedRole === "marketing-head" || normalizedRole === "marketing-head-office"

  // Only marketing roles can generate estimates
  const canGenerateEstimate =
    normalizedRole === "marketing-head" ||
    normalizedRole === "marketing-head-office" ||
    normalizedRole === "marketing-staff" ||
    normalizedRole === "marketing-staff-ho" ||
    normalizedRole === "regional-marketing" ||
    normalizedRole === "admin"

  // Check if user is regional marketing
  const isRegionalMarketing = isRegionalMarketingRole(normalizedRole)

  // Initialize viewMode after isRegionalMarketing is defined
  const [viewMode, setViewMode] = useState<"assigned" | "all">(
    // Regional marketing should see all requests from their location by default
    isRegionalMarketing ? "all" : "assigned",
  ) // New state for view toggle
  const isHeadOfficeMarketingLead = isModuleHead

  // Check if user is regular marketing staff (not head)
  const isRegularMarketingStaff = normalizedRole === "marketing-staff" || normalizedRole === "regional-marketing"

  // Helper function to calculate minutes remaining
  const calculateMinutesRemaining = (expiresAt: string | null) => {
    if (!expiresAt) return undefined
    const now = new Date()
    const expires = new Date(expiresAt)
    return Math.max(0, Math.floor((expires.getTime() - now.getTime()) / 60000))
  }

  // Refresh requests after claim changes
  const refreshRequests = () => {
    setLoading(true)
    if (!user) return

    // Regional marketing should see all requests from their location (autonomous access)
    // Only head office marketing staff should be limited by assignedOnly toggle
    const assignedOnly = isRegularMarketingStaff && !isRegionalMarketing && viewMode === "assigned"
    fetch(`/api/pest-requests?userId=${user.id}&userRole=${roleForQueries}&assignedOnly=${assignedOnly}`)
      .then((res) => res.json())
      .then((result) => {
        if (result.success) {
          setRequests(result.data)
        }
      })
      .catch((err) => {
        console.error("Error refreshing requests:", err)
      })
      .finally(() => {
        setLoading(false)
      })
  }

  useEffect(() => {
    async function fetchRequests() {
      if (!user) return

      try {
        console.log("[v0] Fetching pest requests for user:", user.id, "role:", roleForQueries, "viewMode:", viewMode)
        // Regional marketing should see all requests from their location (autonomous access)
        // Only head office marketing staff should be limited by assignedOnly toggle
        const assignedOnly = isRegularMarketingStaff && !isRegionalMarketing && viewMode === "assigned"
        const response = await fetch(
          `/api/pest-requests?userId=${user.id}&userRole=${roleForQueries}&assignedOnly=${assignedOnly}`,
        )
        const result = await response.json()

        if (result.success) {
          console.log("[v0] Loaded", result.data.length, "pest requests")
          setRequests(result.data)
        } else {
          throw new Error(result.error || "Failed to load requests")
        }
      } catch (error) {
        console.error("[v0] Error fetching pest requests:", error)
        toast({
          title: "Error",
          description: "Failed to load pest requests",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    fetchRequests()
  }, [user, toast, viewMode])

  // Fetch draft estimates when estimates tab is selected
  useEffect(() => {
    async function fetchDraftEstimates() {
      if (!user || tab !== "estimates") return

      try {
        setLoading(true)
        const response = await fetch(`/api/marketing/my-draft-estimates?userId=${user.id}`)
        const result = await response.json()

        if (result.success) {
          setDraftEstimates(result.data)
        } else {
          throw new Error(result.error || "Failed to load draft estimates")
        }
      } catch (error) {
        console.error("[Pest Requests] Error fetching draft estimates:", error)
        toast({
          title: "Error",
          description: "Failed to load draft estimates",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    fetchDraftEstimates()
  }, [user, tab, toast])

  // Add print styles on mount
  useEffect(() => {
    async function fetchTeamMembers() {
      if (!canAssign) return

      try {
        console.log("[Pest Requests List] Fetching team members for assignment...")
        // Fetch only head office marketing staff for pest request assignments
        const response = await fetch("/api/marketing/team-members?head_office_only=true")
        const result = await response.json()

        console.log("[Pest Requests List] Team members API response:", result)

        if (result.success && Array.isArray(result.data)) {
          const mappedMembers = result.data
            .map((member: any) => {
              const id = member.profile_id || member.user_id
              if (!id) {
                return null
              }
              return {
                user_id: String(id),
                user_name: member.user_name || member.full_name || member.email,
                user_email: member.email || "",
                role: member.role_display_name || member.role || "Marketing",
                team_id: member.team_id || null,
                team: member.location ? { name: member.location } : null,
                location_type: member.location_type || "unknown",
              }
            })
            .filter(Boolean) as Array<any>

          console.log("[Pest Requests List] Head office marketing staff fetched:", mappedMembers)
          setTeamMembers(mappedMembers)

          if (mappedMembers.length === 0) {
            toast({
              title: "No Staff Found",
              description: "No marketing staff members available for assignment. Please contact your administrator.",
              variant: "default",
            })
          }
        } else {
          console.warn("[Pest Requests List] No team members data received:", result)
          setTeamMembers([])
          toast({
            title: "No Staff Found",
            description: "No marketing staff members available for assignment. Please contact your administrator.",
            variant: "default",
          })
        }
      } catch (error) {
        console.error("[Pest Requests List] Error fetching team members:", error)
        setTeamMembers([])
        toast({
          title: "Error Loading Staff",
          description: "Failed to load team members. Please try again.",
          variant: "destructive",
        })
      }
    }

    fetchTeamMembers()
  }, [canAssign])

  const canAssignRequest = (request: any) => {
    if (!canAssign) return false

    // If request has no location, allow assignment
    if (!request.location) return true

    // Check if request is from Head Office
    const requestLocationType = request.location?.type || ""
    const isRequestFromHeadOffice = requestLocationType === "head-office"

    // Head Office Marketing can only assign Head Office requests
    if (isHeadOfficeStaff && !isRequestFromHeadOffice) {
      return false
    }

    return true
  }

  const blockHeadOfficeAction = (target?: any): boolean => {
    if (!isHeadOfficeMarketingLead || !target) {
      return false
    }
    if (target.is_from_non_staff) {
      return false
    }
    if (target.assigned_to) {
      return false
    }

    toast({
      title: "Assign this request first",
      description: "Head Office marketing must assign a staff member before taking further action.",
      variant: "destructive",
    })
    setSelectedRequest(target)
    setAssignDialogOpen(true)
    return true
  }

  const handleGenerateEstimateClick = (request: any) => {
    if (!user) {
      return
    }

    const isAssignedToUser = request?.assigned_to === user.id

    // Marketing module heads can generate estimates directly without assignment
    // This includes marketing-head and marketing-head-office roles
    if (isModuleHead) {
      // Redirect directly to estimate generation - no assignment needed for heads
      router.push(`/dashboard/estimates/generate?pestRequestId=${request.id}`)
      return
    }

    // Regional marketing staff can generate estimates for ANY request in their location
    // Head office marketing staff (marketing-staff-ho) can generate for assigned requests
    // Other HO staff must be assigned to the request
    if (!isRegionalMarketing && !isAssignedToUser) {
      toast({
        title: "Not assigned",
        description: "You must be assigned to this request to generate an estimate.",
        variant: "destructive",
      })
      return
    }

    // Redirect to estimate generation page with auto-population
    router.push(`/dashboard/estimates/generate?pestRequestId=${request.id}`)
  }

  const handleAssignRequest = (request: any) => {
    if (!canAssignRequest(request)) {
      toast({
        title: "Regional Restriction",
        description: `This request is from ${request.location?.name || "a regional location"}. Only Regional Marketing staff can assign and work on this request.`,
        variant: "destructive",
      })
      return
    }

    setSelectedRequest(request)
    setAssignDialogOpen(true)
  }

  const handleAssign = async () => {
    if (!selectedMember || !selectedRequest) {
      console.error("[Pest Assignment] Missing data:", { selectedMember, selectedRequest })
      return
    }

    if (!selectedRequest.id) {
      console.error("[Pest Assignment] Selected request has no ID:", selectedRequest)
      toast({
        title: "Invalid Request",
        description: "The selected request is invalid. Please refresh and try again.",
        variant: "destructive",
      })
      return
    }

    setAssigning(true)
    try {
      const member = teamMembers.find((m) => m.user_id === selectedMember)

      if (!member) {
        console.error("[Pest Assignment] Member not found:", { selectedMember, teamMembers })
        toast({
          title: "Select a staff member",
          description: "Choose a marketing staff member before assigning.",
          variant: "destructive",
        })
        setAssigning(false)
        return
      }

      console.log("[Pest Assignment] Assigning request:", {
        requestId: selectedRequest.id,
        requestObject: selectedRequest,
        assignedTo: member.user_id,
        assignedBy: user?.id,
        memberObject: member,
      })

      const response = await fetch("/api/pest-requests/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: selectedRequest.id,
          assignedTo: {
            userId: member.user_id,
            teamId: member.team_id,
            name: member.user_name,
            email: member.user_email,
          },
          assignedBy: {
            userId: user?.id,
            name: user?.full_name,
            role: user?.role_name,
          },
          notes: assignmentNotes,
          priority: assignmentPriority,
        }),
      })

      console.log("[Pest Assignment] HTTP status:", response.status)
      console.log("[Pest Assignment] Response OK:", response.ok)

      // Check if response is actually JSON
      const contentType = response.headers.get("content-type")
      console.log("[Pest Assignment] Content-Type:", contentType)

      if (!contentType || !contentType.includes("application/json")) {
        const text = await response.text()
        console.error("[Pest Assignment] Non-JSON response:", text)
        throw new Error("Server returned non-JSON response")
      }

      const result = await response.json()

      console.log("[Pest Assignment] API response:", result)
      console.log("[Pest Assignment] Result has success field:", "success" in result)

      if (result.success) {
        toast({
          title: "Success",
          description: result.message || "Request assigned successfully",
        })
        setAssignDialogOpen(false)
        setSelectedRequest(null)
        setSelectedMember("")
        setAssignmentNotes("")
        // Refresh requests
        window.location.reload()
      } else {
        console.error("[Pest Assignment] Assignment failed:", result)
        toast({
          title: "Assignment Failed",
          description: result.error || "Failed to assign request",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Error assigning request:", error)
      toast({
        title: "Assignment Failed",
        description: error.message || "Failed to assign request",
        variant: "destructive",
      })
    } finally {
      setAssigning(false)
    }
  }

  const handleApprove = async (requestId: string) => {
    const targetRequest = requests.find((req) => req.id === requestId)
    if (blockHeadOfficeAction(targetRequest)) {
      return
    }

    try {
      const response = await fetch(`/api/pest-requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "approved" }),
      })

      if (response.ok) {
        toast({ title: "Success", description: "Request approved" })
        window.location.reload()
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to approve request", variant: "destructive" })
    }
  }

  const handleReject = async (requestId: string) => {
    const targetRequest = requests.find((req) => req.id === requestId)
    if (blockHeadOfficeAction(targetRequest)) {
      return
    }

    try {
      const response = await fetch(`/api/pest-requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "rejected" }),
      })

      if (response.ok) {
        toast({ title: "Success", description: "Request rejected" })
        window.location.reload()
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to reject request", variant: "destructive" })
    }
  }

  const handleDelete = async (requestId: string) => {
    const targetRequest = requests.find((req) => req.id === requestId)
    if (blockHeadOfficeAction(targetRequest)) {
      return
    }

    if (!window.confirm("Are you sure you want to delete this pest request? This action cannot be undone.")) {
      return
    }

    try {
      const response = await fetch(`/api/pest-requests/${requestId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        const body = await response.json().catch(() => ({
          error: "Unable to delete request",
          title: "Delete Failed",
        }))

        // Show detailed error message from API with 15 second duration
        toast({
          title: body.title || "Delete Failed",
          description: body.error || "This request could not be deleted.",
          variant: "destructive",
          duration: 15000, // 15 seconds
        })

        // If there's contact info, show it in a separate toast after 2 seconds, also lasting 15 seconds
        if (body.contactInfo) {
          setTimeout(() => {
            toast({
              title: "Need Help?",
              description: body.contactInfo,
              variant: "default",
              duration: 15000, // 15 seconds
            })
          }, 2000)
        }
        return
      }

      toast({ title: "Request deleted", description: "The pest request was successfully removed." })
      setRequests((prev) => prev.filter((request) => request.id !== requestId))
    } catch (error: any) {
      toast({
        title: "Delete failed",
        description: error?.message || "An unexpected error occurred while deleting the request.",
        variant: "destructive",
      })
    }
  }

  const handleGeneratePDF = (request: any) => {
    if (blockHeadOfficeAction(request)) {
      return
    }

    try {
      const isStaffRequest = !request.is_from_non_staff
      const serviceNames: string[] = Array.isArray(request.services)
        ? request.services
            .map((service: any) => service?.pest_service_types?.service_name || service?.custom_service_name || "")
            .filter(Boolean)
        : []

      const insectRegex = /insect|mosquito|cockroach|termite|ant|fly/i
      const rodentRegex = /rodent|rat|mouse|mice/i
      const reptileRegex = /reptile|snake|gecko|lizard/i

      const hasInsectControl = serviceNames.some((name) => insectRegex.test(name))
      const hasRodentControl = serviceNames.some((name) => rodentRegex.test(name))
      const hasReptileControl = serviceNames.some((name) => reptileRegex.test(name))

      const otherServices = serviceNames.filter((name) => {
        if (hasInsectControl && insectRegex.test(name)) return false
        if (hasRodentControl && rodentRegex.test(name)) return false
        if (hasReptileControl && reptileRegex.test(name)) return false
        return true
      })

      const locationName =
        request.custom_location_name ||
        request.location?.name ||
        request.assigned_location?.name ||
        request.service_location ||
        "Not provided"
      const facilitiesToBeTreated = request.facility_type
        ? `${request.facility_type}${request.number_of_rooms ? ` - ${request.number_of_rooms} rooms` : ""}`
        : locationName

      const requestedDate = request.requested_service_date || request.scheduled_date || request.created_at
      const applicantDate = request.applicant_signature_date || request.created_at

      const pdfData = {
        id: request.request_number || request.id,
        fullName: request.requested_by_user?.full_name || request.custom_client_name || request.contact_person || "",
        designation:
          request.custom_rank_name ||
          request.rank?.rank_name ||
          request.requested_by_user?.ranks?.rank_name ||
          request.requested_by_user?.rank ||
          "",
        department: request.custom_department_name || request.requested_by_user?.departments?.name || "",
        facilitiesToBeTreated,
        location: locationName,
        services: {
          insectControl: hasInsectControl,
          rodentControl: hasRodentControl,
          reptileControl: hasReptileControl,
          other: otherServices.join(", "),
        },
        allServiceNames: serviceNames, // Pass all actual service names
        dateRequired: requestedDate ? new Date(requestedDate).toLocaleString() : "Not provided",
        telephone: request.requested_by_user?.phone || request.contact_person || "",
        hodName: request.hod_name || "",
        applicantSignatureDate: applicantDate ? new Date(applicantDate).toLocaleDateString() : "",
        isStaff: isStaffRequest,
      }

      const pdfHtml = generatePestControlPDF(pdfData)
      openPDFInNewWindow(pdfHtml, { autoPrint: false })

      toast({
        title: "PDF Generated",
        description: "The PDF has been opened in a new window",
      })
    } catch (error: any) {
      console.error("[v0] Error generating PDF:", error)
      toast({
        title: "Error",
        description: "Failed to generate PDF",
        variant: "destructive",
      })
    }
  }

  const filteredRequests = requests.filter((request) => {
    // Check if services match search
    const servicesMatch =
      Array.isArray(request.services) &&
      request.services.some(
        (s: any) =>
          s?.pest_services?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          s?.custom_service_name?.toLowerCase().includes(searchTerm.toLowerCase()),
      )

    const matchesSearch =
      request.requested_by_user?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.requested_by_user?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.location?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      servicesMatch

    const matchesStatus = statusFilter === "all" || request.status?.toLowerCase() === statusFilter.toLowerCase()

    // Tab-based filtering:
    // "pending" = no estimate OR estimate not approved (draft/pending approval)
    // "dealt" = has approved estimate (ready_for_accounts or sent to accounts)
    const hasEstimate = request.has_estimate || false
    const estimateApproved =
      request.estimate?.ready_for_accounts || request.estimate?.status === "sent_to_accounts" || false
    const matchesTab = tab === "pending" ? !estimateApproved : estimateApproved

    return matchesSearch && matchesStatus && matchesTab
  })

  const totalPages = Math.ceil(filteredRequests.length / entriesPerPage)
  const startIndex = (currentPage - 1) * entriesPerPage
  const paginatedRequests = filteredRequests.slice(startIndex, startIndex + entriesPerPage)

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "completed":
        return "bg-green-500/10 text-green-700 dark:text-green-400"
      case "pending":
        return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
      case "hod-approved":
        return "bg-purple-500/10 text-purple-700 dark:text-purple-400"
      case "in progress":
      case "assigned":
        return "bg-blue-500/10 text-blue-700 dark:text-blue-400"
      case "cancelled":
      case "rejected":
        return "bg-red-500/10 text-red-700 dark:text-red-400"
      default:
        return "bg-gray-500/10 text-gray-700 dark:text-gray-400"
    }
  }

  const renderWorkflowStatus = (workflow: any, request: any) => {
    const stages = [
      {
        label: "Request",
        completed: workflow.requestSubmitted,
        description: "Request submitted",
        date: request.created_at,
      },
      {
        label: "HOD",
        completed: workflow.hodApproved || request.hod_approved,
        description: "HOD approval",
        date: request.hod_approved_at,
      },
      {
        label: "Assigned",
        completed: workflow.marketingAssigned,
        description: "Marketing assigned",
        date: request.assigned_at,
      },
      {
        label: "Estimate",
        completed: workflow.estimateCreated,
        description: "Estimate created",
        date: request.estimate_created_at,
      },
      {
        label: "Approved",
        completed: workflow.estimateApproved,
        description: "Estimate approved",
        date: request.estimate_approved_at,
      },
      {
        label: "Invoice",
        completed: workflow.invoiceGenerated,
        description: "Invoice generated",
        date: request.invoice_generated_at,
      },
      {
        label: "Sent",
        completed: workflow.invoiceSent,
        description: "Invoice sent",
        date: request.invoice_sent_at,
      },
      {
        label: "Payment",
        completed: workflow.paymentReceived,
        description: "Payment received",
        date: request.payment_received_at,
      },
      {
        label: "Completed",
        completed: workflow.paymentCompleted,
        description: "Request completed",
        date: request.completed_at,
      },
    ]

    // Find current stage
    const currentStageIndex = stages.findIndex(
      (stage, index) => stage.completed && (!stages[index + 1] || !stages[index + 1].completed),
    )
    const nextStageIndex = currentStageIndex >= 0 ? currentStageIndex + 1 : 0
    const progressPercentage = currentStageIndex >= 0 ? ((currentStageIndex + 1) / stages.length) * 100 : 0

    // Calculate days since submission
    const daysSinceSubmitted = request.created_at
      ? Math.floor((Date.now() - new Date(request.created_at).getTime()) / (1000 * 60 * 60 * 24))
      : 0

    // Determine if overdue (rough estimate: should complete within 10 business days)
    const isOverdue = daysSinceSubmitted > 10 && !workflow.paymentCompleted

    return (
      <div className="space-y-2">
        {/* Progress bar */}
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-300 ${isOverdue ? "bg-red-500" : "bg-green-500"}`}
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        {/* Stage indicators */}
        <div className="flex items-center justify-between">
          {stages.map((stage, index) => (
            <div key={index} className="flex flex-col items-center relative group">
              <div className="relative">
                {stage.completed ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                ) : index === nextStageIndex ? (
                  <Clock className="h-4 w-4 text-blue-500" />
                ) : (
                  <Circle className="h-4 w-4 text-gray-300" />
                )}
              </div>
              <span className="text-xs text-gray-500 mt-1">{stage.label}</span>

              {/* Tooltip with details */}
              <div className="absolute bottom-full mb-2 hidden group-hover:block bg-black text-white text-xs rounded px-2 py-1 whitespace-nowrap z-10">
                {stage.description}
                {stage.date && <div className="text-xs opacity-75">{new Date(stage.date).toLocaleDateString()}</div>}
              </div>
            </div>
          ))}
        </div>

        {/* Status summary */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>
            Day {daysSinceSubmitted}
            {isOverdue && <span className="text-red-500 ml-1">⚠ Overdue</span>}
          </span>
          <span>{Math.round(progressPercentage)}% complete</span>
        </div>

        {/* Next action indicator */}
        {nextStageIndex < stages.length && (
          <div className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            Next: {stages[nextStageIndex]?.description}
          </div>
        )}
      </div>
    )
  }

  const canDeleteRequest = (request: any) => {
    if (!user) {
      return false
    }

    // Allow deletion if HOD hasn't approved yet
    const hodApproved = request?.hod_approved === true
    if (hodApproved) {
      return false
    }

    const headOfficeRoleAttemptingDelete = isHeadOfficeStaff && request?.requested_by !== user.id
    if (headOfficeRoleAttemptingDelete) {
      return false
    }

    const elevatedRoles = new Set(["admin", "director", "hod"])
    const isOwner = request?.requested_by === user.id
    const hasElevatedRole = elevatedRoles.has(normalizedRole)
    return isOwner || hasElevatedRole
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Clock className="h-8 w-8 animate-spin mx-auto mb-2 text-muted-foreground" />
          <p className="text-muted-foreground">Loading pest requests...</p>
        </div>
      </div>
    )
  }

  // Non-staff view - simpler, document-focused layout
  const isNonStaff = normalizedRole === "non-staff"

  if (isNonStaff) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">My Service Requests</h1>
            <p className="text-muted-foreground mt-1">View your pest control service requests and their status</p>
          </div>
          <Link href="/dashboard/pest-requests/new">
            <Button className="bg-green-600 hover:bg-green-700">
              <Plus className="mr-2 h-4 w-4" />
              New Request
            </Button>
          </Link>
        </div>

        {/* Requests List - Card Layout for Clients */}
        {requests.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No Service Requests Yet</h3>
              <p className="text-muted-foreground mb-4">You haven't submitted any pest control requests.</p>
              <Link href="/dashboard/pest-requests/new">
                <Button className="bg-green-600 hover:bg-green-700">
                  <Plus className="mr-2 h-4 w-4" />
                  Submit Your First Request
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredRequests.map((request, index) => {
              const ownerCanEdit = canEditPestRequest(request, user?.id, normalizedRole)

              return (
                <Card key={request.id} className="border-l-4 border-l-green-600">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">
                          Request #
                          {String(request.id || "")
                            .slice(0, 8)
                            .toUpperCase() || "N/A"}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                          Submitted on {new Date(request.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge
                        variant={
                          request.status === "completed"
                            ? "default"
                            : request.status === "cancelled"
                              ? "destructive"
                              : request.status === "in progress"
                                ? "secondary"
                                : "outline"
                        }
                      >
                        {request.status.toUpperCase()}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <p className="text-sm font-medium">Services Requested:</p>
                        <div className="flex flex-wrap gap-2 mt-1">
                          <Badge variant="secondary" className="text-sm font-semibold">
                            {request.services?.length || 0} {request.services?.length === 1 ? "Service" : "Services"}
                          </Badge>
                          {request.services?.some((s: any) => !s?.service_id && s?.custom_service_name) && (
                            <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-300">
                              Includes Custom
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-medium">Location:</p>
                        <p className="text-sm text-muted-foreground">{request.locations?.name || "Not specified"}</p>
                      </div>
                      {request.requested_service_date && (
                        <div>
                          <p className="text-sm font-medium">Requested Date:</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(request.requested_service_date).toLocaleDateString()}
                          </p>
                        </div>
                      )}
                      {request.description && (
                        <div>
                          <p className="text-sm font-medium">Description:</p>
                          <p className="text-sm text-muted-foreground">{request.description}</p>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 mt-4 pt-3 border-t">
                      <Link href={`/dashboard/pest-requests/${request.id}`}>
                        <Button variant="outline" size="sm">
                          <Eye className="mr-2 h-3 w-3" />
                          View Details
                        </Button>
                      </Link>
                      {ownerCanEdit && (
                        <Link href={`/dashboard/pest-requests/${request.id}/edit`}>
                          <Button variant="outline" size="sm">
                            <Pencil className="mr-2 h-3 w-3" />
                            Edit Request
                          </Button>
                        </Link>
                      )}
                      {/* Hide download button for client role users */}
                      {request.status === "pending" && normalizedRole !== "client" && (
                        <Button variant="outline" size="sm" onClick={() => handleGeneratePDF(request)}>
                          <Download className="mr-2 h-3 w-3" />
                          Download PDF
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6" id="pest-requests-content">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Manage Pest Requests</h1>
          <p className="text-muted-foreground mt-1">
            View and track pest control service requests through the entire workflow
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isRegularMarketingStaff && (
            <div className="flex items-center gap-2 bg-muted rounded-md p-1">
              <Button
                variant={viewMode === "assigned" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("assigned")}
              >
                My Assigned
              </Button>
              <Button variant={viewMode === "all" ? "default" : "ghost"} size="sm" onClick={() => setViewMode("all")}>
                All Requests
              </Button>
            </div>
          )}
          <Link href="/dashboard/pest-requests/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add A Pest Request
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle>Pest Requests</CardTitle>
          <CardDescription>Filter and search your pest control requests</CardDescription>

          {/* Tab Navigation */}
          <div className="flex gap-2 mt-4 border-b">
            <button
              onClick={() => {
                setTab("pending")
                setCurrentPage(1)
              }}
              className={`px-4 py-2 font-medium transition-colors ${
                tab === "pending"
                  ? "border-b-2 border-primary text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Clock className="inline-block w-4 h-4 mr-2" />
              Pending Requests
            </button>
            <button
              onClick={() => {
                setTab("dealt")
                setCurrentPage(1)
              }}
              className={`px-4 py-2 font-medium transition-colors ${
                tab === "dealt"
                  ? "border-b-2 border-primary text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <CheckCircle className="inline-block w-4 h-4 mr-2" />
              Already Dealt Requests
            </button>
            {(normalizedRole === "marketing-staff-ho" || normalizedRole === "marketing-staff") && (
              <button
                onClick={() => {
                  setTab("estimates")
                  setCurrentPage(1)
                }}
                className={`px-4 py-2 font-medium transition-colors ${
                  tab === "estimates"
                    ? "border-b-2 border-primary text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <FileText className="inline-block w-4 h-4 mr-2" />
                My Draft Estimates
                {draftEstimates.filter((e: any) => e.approvalStatus === "approved" && !e.jcrNumber).length > 0 && (
                  <Badge
                    variant="destructive"
                    className="ml-2 h-5 w-5 rounded-full p-0 text-xs flex items-center justify-center animate-pulse"
                  >
                    {draftEstimates.filter((e: any) => e.approvalStatus === "approved" && !e.jcrNumber).length}
                  </Badge>
                )}
              </button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Show</span>
              <Select value={entriesPerPage.toString()} onValueChange={(v) => setEntriesPerPage(Number(v))}>
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-sm text-muted-foreground">entries</span>
            </div>

            <div className="flex flex-1 items-center gap-2 md:max-w-md">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search requests..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="assigned">Assigned</SelectItem>
                  <SelectItem value="in progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Draft Estimates Table */}
      {tab === "estimates" ? (
        <>
          {/* Alert for approved estimates needing JCR */}
          {draftEstimates.filter((e: any) => e.approvalStatus === "approved" && !e.jcrNumber).length > 0 && (
            <Card className="border-green-500 bg-green-50 mb-4">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 animate-pulse" />
                  <div className="flex-1">
                    <p className="font-medium text-green-900">
                      Action Required:{" "}
                      {draftEstimates.filter((e: any) => e.approvalStatus === "approved" && !e.jcrNumber).length}{" "}
                      Approved{" "}
                      {draftEstimates.filter((e: any) => e.approvalStatus === "approved" && !e.jcrNumber).length === 1
                        ? "Estimate"
                        : "Estimates"}{" "}
                      Awaiting JCR
                    </p>
                    <p className="text-sm text-green-800 mt-1">
                      Your draft estimates have been approved by the Marketing Head. Please add JCR numbers to finalize
                      and send them to the Accounts module.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Alert for rejected estimates needing revision */}
          {draftEstimates.filter((e: any) => e.approvalStatus === "rejected").length > 0 && (
            <Card className="border-red-500 bg-red-50 mb-4">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-medium text-red-900">
                      Revision Required: {draftEstimates.filter((e: any) => e.approvalStatus === "rejected").length}{" "}
                      {draftEstimates.filter((e: any) => e.approvalStatus === "rejected").length === 1
                        ? "Estimate"
                        : "Estimates"}{" "}
                      Rejected
                    </p>
                    <p className="text-sm text-red-800 mt-1">
                      Some of your estimates have been rejected. Please review the feedback and revise them.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card id="draft-estimates-table">
            <CardHeader>
              <CardTitle>My Draft Estimates - Approval Status</CardTitle>
              <CardDescription>
                View your draft estimates and their approval status. Click on approved estimates to add JCR and
                finalize.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-muted-foreground">Loading draft estimates...</div>
                </div>
              ) : draftEstimates.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                  <FileText className="h-12 w-12 text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">No draft estimates found</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Draft estimates you create will appear here with their approval status
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">S/N</TableHead>
                        <TableHead>ESTIMATE #</TableHead>
                        <TableHead>REQUEST / CLIENT</TableHead>
                        <TableHead>LOCATION</TableHead>
                        <TableHead>APPROVAL STATUS</TableHead>
                        <TableHead>APPROVED BY</TableHead>
                        <TableHead>DATE</TableHead>
                        <TableHead className="text-right">ACTIONS</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {draftEstimates.map((estimate: any, index: number) => {
                        const needsJCR = estimate.approvalStatus === "approved" && !estimate.jcrNumber
                        const isRejected = estimate.approvalStatus === "rejected"
                        const isPending =
                          estimate.approvalStatus === "pending" || estimate.status === "pending_approval"

                        return (
                          <TableRow key={estimate.id} className={needsJCR ? "bg-green-50/50" : ""}>
                            <TableCell className="font-medium">{index + 1}</TableCell>
                            <TableCell>
                              <div className="text-sm">
                                <div className="font-medium">{estimate.estimateNumber || "N/A"}</div>
                                {estimate.jcrNumber && (
                                  <div className="text-xs text-muted-foreground">JCR: {estimate.jcrNumber}</div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm">
                                <div className="font-medium">{estimate.pestRequest.requestNumber || "N/A"}</div>
                                <div className="text-xs text-muted-foreground">
                                  {estimate.pestRequest.clientName || estimate.pestRequest.requester}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>{estimate.pestRequest.location || "N/A"}</TableCell>
                            <TableCell>
                              {needsJCR ? (
                                <Badge className="bg-green-600 hover:bg-green-700 animate-pulse">
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  APPROVED - ADD JCR
                                </Badge>
                              ) : (
                                <Badge
                                  variant={
                                    estimate.approvalStatus === "approved"
                                      ? "default"
                                      : isRejected
                                        ? "destructive"
                                        : "outline"
                                  }
                                  className={
                                    estimate.approvalStatus === "approved"
                                      ? "bg-green-600 hover:bg-green-700"
                                      : isRejected
                                        ? "bg-red-600 hover:bg-red-700"
                                        : "bg-yellow-100 text-yellow-800 border-yellow-300"
                                  }
                                >
                                  {estimate.approvalStatus === "approved" && <CheckCircle className="w-3 h-3 mr-1" />}
                                  {isRejected && <XCircle className="w-3 h-3 mr-1" />}
                                  {isPending && <Clock className="w-3 h-3 mr-1" />}
                                  {estimate.approvalStatus.toUpperCase()}
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="text-sm">
                                {estimate.approvedBy || <span className="text-muted-foreground">Pending review</span>}
                                {estimate.approvalNotes && (
                                  <div
                                    className="text-xs text-muted-foreground mt-1 max-w-[200px] truncate"
                                    title={estimate.approvalNotes}
                                  >
                                    Note: {estimate.approvalNotes}
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {estimate.approvedAt
                                ? new Date(estimate.approvedAt).toLocaleDateString()
                                : new Date(estimate.createdAt).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                {needsJCR ? (
                                  <Link href={`/dashboard/estimates/generate?estimateId=${estimate.id}`}>
                                    <Button size="sm" className="bg-green-600 hover:bg-green-700">
                                      <FileText className="mr-2 h-3 w-3" />
                                      Add JCR Now
                                    </Button>
                                  </Link>
                                ) : isRejected ? (
                                  <>
                                    <Link href={`/dashboard/estimates/generate?estimateId=${estimate.id}`}>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="text-orange-600 hover:text-orange-700 bg-transparent"
                                      >
                                        <Edit className="mr-2 h-3 w-3" />
                                        Revise
                                      </Button>
                                    </Link>
                                    <Link href={`/dashboard/estimates/view/${estimate.id}`}>
                                      <Button size="sm" variant="ghost">
                                        <Eye className="mr-2 h-3 w-3" />
                                        View
                                      </Button>
                                    </Link>
                                  </>
                                ) : isPending ? (
                                  <Link href={`/dashboard/estimates/view/${estimate.id}`}>
                                    <Button size="sm" variant="outline">
                                      <Eye className="mr-2 h-3 w-3" />
                                      View
                                    </Button>
                                  </Link>
                                ) : (
                                  <Link href={`/dashboard/estimates/view/${estimate.id}`}>
                                    <Button size="sm" variant="outline">
                                      <Eye className="mr-2 h-3 w-3" />
                                      View
                                    </Button>
                                  </Link>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        /* Requests Table */
        <Card id="pest-requests-table">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">S/N</TableHead>
                    <TableHead>REQUESTER</TableHead>
                    <TableHead>SERVICES REQUESTED</TableHead>
                    <TableHead>STATUS</TableHead>
                    <TableHead>LOCATION</TableHead>
                    <TableHead>ASSIGNED TO</TableHead>
                    {tab === "dealt" && <TableHead>ESTIMATE BY</TableHead>}
                    <TableHead className="text-right no-print">ACTIONS</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedRequests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                        No pest control requests found
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedRequests.map((request, index) => {
                      const ownerCanEdit = canEditPestRequest(request, user?.id, normalizedRole)

                      return (
                        <TableRow key={request.id}>
                          <TableCell className="font-medium">{startIndex + index + 1}</TableCell>
                          <TableCell className="font-medium">
                            {request.requested_by_user?.full_name || request.requested_by_user?.email || "N/A"}
                          </TableCell>
                          <TableCell>
                            {Array.isArray(request.services) && request.services.length > 0 ? (
                              <div className="flex items-center gap-2">
                                <Badge variant="secondary" className="font-semibold">
                                  {request.services.length} {request.services.length === 1 ? "Service" : "Services"}
                                </Badge>
                                {request.services.some((s: any) => !s?.service_id && s?.custom_service_name) && (
                                  <Badge
                                    variant="outline"
                                    className="text-xs bg-amber-50 text-amber-700 border-amber-300"
                                  >
                                    Custom
                                  </Badge>
                                )}
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-sm">No services</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(request.status)}>
                              {request.status === "hod-approved" ? "HOD Approved" : request.status || "Pending"}
                            </Badge>
                          </TableCell>
                          <TableCell>{request.location?.name || "N/A"}</TableCell>
                          <TableCell>
                            {request.assigned_to_user ? (
                              <div className="text-sm">
                                <div className="font-medium">{request.assigned_to_user.full_name}</div>
                                <div className="text-muted-foreground text-xs">{request.assigned_to_user.email}</div>
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-sm">Not assigned</span>
                            )}
                          </TableCell>
                          {tab === "dealt" && (
                            <TableCell>
                              {request.estimate_created_by ? (
                                <div className="text-sm">
                                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                    <CheckCircle2 className="w-3 h-3 mr-1" />
                                    {request.estimate_created_by}
                                  </Badge>
                                  {request.estimate_number && (
                                    <div className="text-xs text-muted-foreground mt-1">{request.estimate_number}</div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-muted-foreground text-sm">N/A</span>
                              )}
                            </TableCell>
                          )}
                          <TableCell className="text-right no-print">
                            <div className="flex items-center justify-end gap-2">
                              {/* View - Always visible */}
                              <Button variant="ghost" size="sm" title="View Details" asChild>
                                <Link href={`/dashboard/pest-requests/${request.id}`}>
                                  <Eye className="h-4 w-4" />
                                </Link>
                              </Button>

                              {/* Edit - Visible for owner if not assigned by marketing */}
                              {ownerCanEdit && !request.has_estimate && (
                                <Button variant="ghost" size="sm" title="Edit Request" asChild>
                                  <Link href={`/dashboard/pest-requests/${request.id}/edit`}>
                                    <Pencil className="h-4 w-4" />
                                  </Link>
                                </Button>
                              )}

                              {/* Download PDF - Always visible */}
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Download PDF"
                                onClick={() => handleGeneratePDF(request)}
                              >
                                <Download className="h-4 w-4" />
                              </Button>

                              {/* Delete - Visible for owner/admins if not assigned or approved */}
                              {/* Admin can always delete; others can only delete if no estimate exists */}
                              {(normalizedRole === "admin" || (!request.has_estimate && canDeleteRequest(request))) && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  title={request.has_estimate ? "Delete Request (Admin Only)" : "Delete Request"}
                                  onClick={() => handleDelete(request.id)}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              )}

                              {/* Marketing-specific actions below */}
                              {/* Generate Estimate button ONLY visible when status is pending and no estimate exists */}
                              {!request.has_estimate && request.status === "pending" && (
                                <>
                                  {/* Regional marketing ONLY sees Generate Estimate (no Claim button) */}
                                  {/* Head office MARKETING HEAD sees Claim button ONLY for head office requests (not marketing-staff-ho) */}
                                  {normalizedRole === "marketing-head-office" &&
                                    !isRegionalMarketing &&
                                    user?.location_id === request.location_id && (
                                      <ClaimButton
                                        requestId={request.id}
                                        requestType="pest"
                                        isClaimed={!!request.claimed_by}
                                        isClaimedByCurrentUser={request.claimed_by === user?.id}
                                        onClaimChange={refreshRequests}
                                      />
                                    )}

                                  {/* Regional marketing: Generate Estimate (no assignment required) */}
                                  {/* Head office marketing staff: Generate Estimate ONLY when assigned */}
                                  {isRegionalMarketing && canGenerateEstimate && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      title="Generate Estimate"
                                      onClick={() => handleGenerateEstimateClick(request)}
                                    >
                                      <FileText className="h-4 w-4 mr-1" />
                                      Generate Estimate
                                    </Button>
                                  )}

                                  {!isRegionalMarketing &&
                                    request.assigned_to === user?.id && (
                                      <Button
                                        variant="default"
                                        size="sm"
                                        title="Generate Estimate - You are assigned to this request"
                                        onClick={() => handleGenerateEstimateClick(request)}
                                        className="bg-green-600 hover:bg-green-700"
                                      >
                                        <FileText className="h-4 w-4 mr-1" />
                                        Generate Estimate
                                      </Button>
                                    )}

                                  {canAssign && request.status === "pending" && (
                                    <>
                                      {isHeadOfficeMarketingLead && (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => handleAssignRequest(request)}
                                          disabled={!canAssignRequest(request)}
                                          title={
                                            !canAssignRequest(request)
                                              ? `Regional request - can only be assigned by ${request.location?.name || "regional"} staff`
                                              : "Assign to marketing staff"
                                          }
                                        >
                                          <UserPlus className="h-4 w-4 mr-1" />
                                          {canAssignRequest(request) ? "Assign" : "View Only"}
                                        </Button>
                                      )}
                                      {/* Only show approve/reject for head office requests or non-HO staff */}
                                      {request.location?.type === "head-office" && (
                                        <>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            title="Approve Request"
                                            onClick={() => handleApprove(request.id)}
                                          >
                                            <CheckCircle className="h-4 w-4 text-green-600" />
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            title="Reject Request"
                                            onClick={() => handleReject(request.id)}
                                          >
                                            <XCircle className="h-4 w-4 text-red-600" />
                                          </Button>
                                        </>
                                      )}
                                    </>
                                  )}
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t px-6 py-4">
                <p className="text-sm text-muted-foreground">
                  Showing {startIndex + 1} to {Math.min(startIndex + entriesPerPage, filteredRequests.length)} of{" "}
                  {filteredRequests.length} entries
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((page) => (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(page)}
                        className="w-8"
                      >
                        {page}
                      </Button>
                    ))}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Request to Team Member</DialogTitle>
            <DialogDescription>Select a team member to assign this pest control request to.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="team-member">Team Member</Label>
              <Select value={selectedMember} onValueChange={setSelectedMember}>
                <SelectTrigger id="team-member">
                  <SelectValue placeholder="Select a team member" />
                </SelectTrigger>
                <SelectContent>
                  {teamMembers.map((member) => (
                    <SelectItem key={member.user_id} value={member.user_id}>
                      {member.user_name} - {member.role} ({member.team?.name || "No Team"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select value={assignmentPriority} onValueChange={setAssignmentPriority}>
                <SelectTrigger id="priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Assignment Notes</Label>
              <Textarea
                id="notes"
                placeholder="Add any special instructions or notes..."
                value={assignmentNotes}
                onChange={(e) => setAssignmentNotes(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialogOpen(false)} disabled={assigning}>
              Cancel
            </Button>
            <Button onClick={handleAssign} disabled={!selectedMember || assigning}>
              {assigning ? "Assigning..." : "Assign Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
