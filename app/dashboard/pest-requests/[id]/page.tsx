"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ArrowLeft,
  Edit,
  MapPin,
  Calendar,
  User,
  FileText,
  AlertCircle,
  CheckCircle,
  CheckCircle2,
  Lock,
  Unlock,
  Printer,
  Download,
  Trash2,
  UserPlus,
  FileCheck,
} from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"
import { generatePestControlPDF, openPDFInNewWindow } from "@/lib/pdf-templates"
import { normalizeRoleName } from "@/lib/roles"
import { canEditPestRequest } from "@/lib/request-permissions"

export default function PestRequestDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const { user } = useAuth()
  const [request, setRequest] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [claiming, setClaiming] = useState(false)
  const [showAssignDialog, setShowAssignDialog] = useState(false)
  const [marketingStaff, setMarketingStaff] = useState<any[]>([])
  const [selectedStaff, setSelectedStaff] = useState<string[]>([])
  const [assignmentNotes, setAssignmentNotes] = useState("")
  const [assigning, setAssigning] = useState(false)
  
  // MoMo payment state
  const [showPaymentDialog, setShowPaymentDialog] = useState(false)
  const [phoneNumber, setPhoneNumber] = useState("")
  const [momoProvider, setMomoProvider] = useState<"mtn" | "vodafone" | "airteltigo">("mtn")
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    async function fetchRequest() {
      if (!params.id || !user) return

      try {
        const response = await fetch(`/api/pest-requests/${params.id}`)
        const result = await response.json()

        if (result.success) {
          console.log("[Pest Request Page] Full data received:", result.data)
          console.log("[Pest Request Page] Services array:", result.data?.services)
          setRequest(result.data)
        } else {
          throw new Error(result.error || "Failed to load request")
        }
      } catch (error) {
        console.error("[v0] Error fetching pest request:", error)
        toast({
          title: "Error",
          description: "Failed to load request details",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    fetchRequest()
  }, [params.id, user, toast])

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

  const getPriorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case "high":
        return "bg-red-500/10 text-red-700 dark:text-red-400"
      case "medium":
        return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
      case "low":
        return "bg-green-500/10 text-green-700 dark:text-green-400"
      default:
        return "bg-gray-500/10 text-gray-700 dark:text-gray-400"
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading request details...</p>
        </div>
      </div>
    )
  }

  if (!request) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Request Not Found</h2>
        <p className="text-muted-foreground mb-4">The pest control request you're looking for doesn't exist.</p>
        <Button onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Go Back
        </Button>
      </div>
    )
  }

  const normalizedRole = normalizeRoleName(user?.role_name)
  const ownerCanEdit = canEditPestRequest(request, user?.id, normalizedRole)

  const canDelete = () => {
    if (!user) {
      return false
    }
    
    // Admin can always delete
    if (normalizedRole === "admin") {
      return true
    }
    
    // Block deletion if estimate has been generated (except admin above)
    if (request?.has_estimate || request?.estimate) {
      return false
    }
    
    // Allow deletion if HOD hasn't approved yet
    const hodApproved = request?.hod_approved === true || request?.status?.toLowerCase() === "hod-approved"
    if (hodApproved) {
      return false
    }
    
    const elevatedRoles = new Set([
      "admin",
      "director",
      "marketing-head",
      "marketing-head-office",
      "hod",
    ])
    const isOwner = request?.requested_by === user.id
    const hasElevatedRole = elevatedRoles.has(normalizedRole)

    if (isOwner) {
      return ownerCanEdit
    }

    return hasElevatedRole
  }

  // Check if user is marketing and can claim/release
  const marketingRoles = new Set(["marketing-head", "marketing-head-office", "regional-marketing"])
  const headOfficeRoles = new Set(["marketing-head", "marketing-head-office", "admin", "director", "hod"])
  const isMarketing = marketingRoles.has(normalizedRole)
  const isHeadOffice = headOfficeRoles.has(normalizedRole)
  
  // Check if user is specifically head office marketing (not admin/director/hod)
  const isHeadOfficeMarketingOnly = normalizedRole === "marketing-head-office" || 
    (normalizedRole === "marketing-head" && user?.location_type === "head-office")
  
  // Check if request is from non-head office location
  const isRequestFromNonHeadOffice = request?.location?.type !== "head-office"
  
  // Check if request has already been dealt with (has estimate)
  const hasBeenDealtWith = request?.has_estimate || false
  
  // User is already assigned to the request - no need to claim
  const isAssignedToRequest = request.assigned_to === user?.id
  
  // Head office marketing staff (not heads) can only work on requests assigned to them by marketing head
  const isHeadOfficeMarketingStaff = normalizedRole === "marketing-staff-ho"
  
  // Can claim only if: 
  // 1. is marketing, from non-staff, not claimed, NOT already assigned, AND not dealt with
  // 2. NOT a head office marketing staff (they can only work on assigned requests)
  const canClaim = isMarketing && !isHeadOfficeMarketingStaff && request.is_from_non_staff && !request.claimed_by && !isAssignedToRequest && !hasBeenDealtWith
  const canRelease = isMarketing && !isHeadOfficeMarketingStaff && request.is_from_non_staff && (request.claimed_by === user?.id || isHeadOffice) && !hasBeenDealtWith
  
  // View only if:
  // 1. Head office staff viewing a request claimed by someone else
  // 2. Head office marketing staff viewing a non-head office request (can view/print but not work on it)
  // 3. Request has already been dealt with (has estimate) - show view-only mode for everyone
  const isViewOnly = (isHeadOffice && request.claimed_by && request.claimed_by !== user?.id) ||
    (isHeadOfficeMarketingOnly && isRequestFromNonHeadOffice) ||
    hasBeenDealtWith
  
  // Can generate estimate ONLY if:
  // 1. User is marketing staff (marketing-staff-ho, regional-marketing, marketing-staff) OR marketing head
  // 2. Request is SPECIFICALLY ASSIGNED to the current user (not just claimed)
  // 3. Request doesn't already have an estimate with JCR (final estimate)
  // Marketing heads can override and generate estimates for any request
  const isMarketingStaff = normalizedRole === "marketing-staff-ho" || normalizedRole === "regional-marketing" || normalizedRole === "marketing-staff"
  const isMarketingHead = normalizedRole === "marketing-head" || normalizedRole === "marketing-head-office"
  // Check if estimate exists AND has JCR number (final estimate that cannot be duplicated)
  const hasExistingEstimate = hasBeenDealtWith || request?.estimate || request?.estimate_id
  const hasJcrEstimate = request?.estimate?.jcr_number || request?.estimate?.ready_for_accounts
  const canGenerateEstimate = (isAssignedToRequest && (isMarketingStaff || isMarketingHead)) && !hasExistingEstimate && !hasJcrEstimate

  const handleClaim = async () => {
    setClaiming(true)
    try {
      const response = await fetch(`/api/pest-requests/${request.id}/claim`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "claim" }),
      })

      const result = await response.json()

      if (response.ok && result.success) {
        toast({
          title: "Request Claimed",
          description: "You have successfully claimed this request",
        })
        // Refresh request data
        const refreshResponse = await fetch(`/api/pest-requests/${params.id}`)
        const refreshResult = await refreshResponse.json()
        if (refreshResult.success) {
          setRequest(refreshResult.data)
        }
      } else {
        throw new Error(result.error || "Failed to claim request")
      }
    } catch (error: any) {
      console.error("[v0] Error claiming request:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to claim request",
        variant: "destructive",
      })
    } finally {
      setClaiming(false)
    }
  }

  const handleRelease = async () => {
    setClaiming(true)
    try {
      const response = await fetch(`/api/pest-requests/${request.id}/claim`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "release" }),
      })

      const result = await response.json()

      if (response.ok && result.success) {
        toast({
          title: "Request Released",
          description: "You have successfully released this request",
        })
        // Refresh request data
        const refreshResponse = await fetch(`/api/pest-requests/${params.id}`)
        const refreshResult = await refreshResponse.json()
        if (refreshResult.success) {
          setRequest(refreshResult.data)
        }
      } else {
        throw new Error(result.error || "Failed to release request")
      }
    } catch (error: any) {
      console.error("[v0] Error releasing request:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to release request",
        variant: "destructive",
      })
    } finally {
      setClaiming(false)
    }
  }

  const fetchMarketingStaff = async () => {
    try {
      console.log("[Pest Request] Fetching marketing staff for assignment...")
      // Fetch only head office marketing staff for pest request assignments
      const response = await fetch("/api/marketing/team-members?head_office_only=true")
      const result = await response.json()
      
      console.log("[Pest Request] Team members API response:", result)

      if (result.success && Array.isArray(result.data)) {
        const mappedStaff = result.data
          .map((member: any) => {
            const id = member.profile_id || member.user_id
            if (!id) {
              return null
            }
            return {
              id: String(id),
              full_name: member.user_name || member.full_name || member.email,
              email: member.email || "",
              role_name: member.role_display_name || member.role || "Marketing",
              location_type: member.location_type || "unknown"
            }
          })
          .filter(Boolean) as Array<{ 
            id: string; 
            full_name?: string; 
            email?: string; 
            role_name?: string;
            location_type?: string;
          }>

        console.log("[Pest Request] Head office marketing staff fetched:", mappedStaff)
        setMarketingStaff(mappedStaff)
      } else {
        console.warn("[Pest Request] No marketing staff data received:", result)
        setMarketingStaff([])
        toast({
          title: "No Staff Found",
          description: "No marketing staff members available for assignment. Please contact your administrator.",
          variant: "default",
        })
      }
    } catch (error) {
      console.error("[Pest Request] Error fetching marketing staff:", error)
      setMarketingStaff([])
      toast({
        title: "Error Loading Staff",
        description: "Failed to load team members. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleAssignClick = () => {
    fetchMarketingStaff()
    setShowAssignDialog(true)
  }

  const handleAssign = async () => {
    if (selectedStaff.length === 0) {
      toast({
        title: "No staff selected",
        description: "Please select at least one staff member to assign",
        variant: "destructive",
      })
      return
    }

    setAssigning(true)
    try {
      const response = await fetch(`/api/pest-requests/${request.id}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assigned_to: selectedStaff,
          notes: assignmentNotes || null,
        }),
      })

      const result = await response.json()

      if (response.ok && result.success) {
        toast({
          title: "Request Assigned",
          description: result.message || "Request has been successfully assigned",
        })
        setShowAssignDialog(false)
        setSelectedStaff([])
        setAssignmentNotes("")
        // Refresh request data
        const refreshResponse = await fetch(`/api/pest-requests/${params.id}`)
        const refreshResult = await refreshResponse.json()
        if (refreshResult.success) {
          setRequest(refreshResult.data)
        }
      } else {
        throw new Error(result.error || "Failed to assign request")
      }
    } catch (error: any) {
      console.error("[Pest Request] Error assigning request:", error)
      toast({
        title: "Assignment Failed",
        description: error.message || "Failed to assign request",
        variant: "destructive",
      })
    } finally {
      setAssigning(false)
    }
  }

  const toggleStaffSelection = (staffId: string) => {
    setSelectedStaff((prev) =>
      prev.includes(staffId) ? prev.filter((id) => id !== staffId) : [...prev, staffId]
    )
  }

  const handleMoMoPayment = async () => {
    if (!phoneNumber || phoneNumber.length < 10) {
      toast({
        title: "Invalid Phone Number",
        description: "Please enter a valid mobile money phone number",
        variant: "destructive",
      })
      return
    }

    setProcessing(true)
    try {
      const response = await fetch("/api/payments/momo/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: request.invoice.id,
          phoneNumber,
          provider: momoProvider,
          customerEmail: request.requester_email || request.client_email,
          customerName: request.custom_client_name || request.client_name,
        }),
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Payment Initiated",
          description: `Check your ${momoProvider.toUpperCase()} phone for the payment prompt`,
        })
        setShowPaymentDialog(false)
        setPhoneNumber("")
        // Refresh request data after a few seconds
        setTimeout(() => {
          window.location.reload()
        }, 3000)
      } else {
        throw new Error(result.error || "Payment initiation failed")
      }
    } catch (error: any) {
      toast({
        title: "Payment Failed",
        description: error.message || "Failed to initiate mobile money payment",
        variant: "destructive",
      })
    } finally {
      setProcessing(false)
    }
  }

  const handleOpenKowriMarketplace = () => {
    if (!request?.invoice) {
      toast({
        title: "Invoice not ready",
        description: "There is no invoice available for payment yet.",
        variant: "destructive",
      })
      return
    }

    toast({
      title: "Kowri Marketplace Unavailable",
      description: "Use the direct MoMo payment button in this dialog while Kowri merchant 6119 is being fixed.",
      variant: "destructive",
    })
  }

  const isHeadOfficeMarketingLead = normalizedRole === "marketing-head-office"

  const blockHeadOfficeAction = (currentRequest?: any): boolean => {
    if (!isHeadOfficeMarketingLead || !currentRequest) {
      return false
    }
    if (currentRequest.is_from_non_staff) {
      return false
    }
    if (currentRequest.assigned_to) {
      return false
    }

    toast({
      title: "Assign this request first",
      description: "Head Office marketing must assign a staff member before taking further action.",
      variant: "destructive",
    })
    setShowAssignDialog(true)
    return true
  }

  const handleDelete = async () => {
    if (!request) {
      return
    }

    if (blockHeadOfficeAction(request)) {
      return
    }

    if (!window.confirm("Delete this pest request? Approved or completed requests cannot be removed.")) {
      return
    }

    try {
      const response = await fetch(`/api/pest-requests/${request.id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        const body = await response.json().catch(() => ({ 
          error: "Unable to delete request",
          title: "Delete Failed"
        }))
        
        // Show detailed error message with 15 second duration
        toast({
          title: body.title || "Delete failed",
          description: body.error || "This request could not be deleted. It may already be approved.",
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

      toast({
        title: "Request deleted",
        description: "The pest request was removed successfully.",
      })
      router.push("/dashboard/pest-requests")
    } catch (error: any) {
      toast({
        title: "Delete failed",
        description: error?.message || "This request could not be deleted. It may already be approved.",
        variant: "destructive",
        duration: 15000, // 15 seconds
      })
    }
  }

  const buildPdfData = (audience: "staff" | "non-staff" | "auto" = "auto") => {
    if (!request) {
      return null
    }

    const isStaffDocument = audience === "auto" ? !request.is_from_non_staff : audience === "staff"
    
    console.log("[Pest PDF] Request services:", request.services)
    
    const serviceNames: string[] = Array.isArray(request.services)
      ? request.services
          .map((service: any) => {
            const name = service?.pest_service_types?.service_name || service?.custom_service_name || ""
            console.log("[Pest PDF] Service:", service, "Name:", name)
            return name
          })
          .filter(Boolean)
      : []
    
    console.log("[Pest PDF] Service names extracted:", serviceNames)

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

    const locationName = request.custom_location_name || request.location?.name || request.assigned_location?.name || request.service_location || "Not provided"
    const facilitiesToBeTreated = request.facility_type
      ? `${request.facility_type}${request.number_of_rooms ? ` - ${request.number_of_rooms} rooms` : ""}`
      : locationName

    const requestedDate = request.requested_service_date || request.scheduled_date || request.created_at
    const applicantDate = request.applicant_signature_date || request.created_at

    return {
      id: request.request_number || request.id,
      fullName:
        request.requested_by_user?.full_name || request.custom_client_name || request.contact_person || "",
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
      isStaff: isStaffDocument,
    }
  }

  const handleGeneratePdf = (
    audience: "staff" | "non-staff",
    mode: "print" | "download"
  ) => {
    if (blockHeadOfficeAction(request)) {
      return
    }

    const pdfData = buildPdfData(audience)
    if (!pdfData) {
      toast({ title: "PDF unavailable", description: "Request data is incomplete", variant: "destructive" })
      return
    }

    const html = generatePestControlPDF(pdfData)
    openPDFInNewWindow(html, { autoPrint: mode === "print" })
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Pest Request Details</h1>
            <p className="text-muted-foreground mt-1">Request ID: #{request.id}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {/* Action buttons for staff (View, Print, Download, Edit) */}
          {normalizedRole !== 'client' && (
            <>
              {/* Print & Download Options - Staff Template */}
              <div className="flex items-center gap-2 border-r pr-2">
                <span className="text-xs text-muted-foreground font-semibold">STAFF TEMPLATE:</span>
                <Button
                  variant={request.is_from_non_staff ? "outline" : "default"}
                  size="sm"
                  onClick={() => handleGeneratePdf("staff", "print")}
                  title="Print the staff-facing template"
                >
                  <Printer className="mr-1 h-3 w-3" />
                  Print
                </Button>
                <Button
                  variant={request.is_from_non_staff ? "outline" : "default"}
                  size="sm"
                  onClick={() => handleGeneratePdf("staff", "download")}
                  title="Download the staff PDF version"
                >
                  <Download className="mr-1 h-3 w-3" />
                  Download
                </Button>
              </div>
              {/* Print & Download Options - Non-Staff Template */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-semibold">NON-STAFF TEMPLATE:</span>
                <Button
                  variant={request.is_from_non_staff ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleGeneratePdf("non-staff", "print")}
                  title="Print the non-staff template"
                >
                  <Printer className="mr-1 h-3 w-3" />
                  Print
                </Button>
                <Button
                  variant={request.is_from_non_staff ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleGeneratePdf("non-staff", "download")}
                  title="Download the non-staff PDF version"
                >
                  <Download className="mr-1 h-3 w-3" />
                  Download
                </Button>
              </div>
            </>
          )}
          {/* Edit Button - Shows for users with edit permissions */}
          {ownerCanEdit && !isViewOnly && (
            <Link href={`/dashboard/pest-requests/${request.id}/edit`}>
              <Button variant="secondary">
                <Edit className="mr-2 h-4 w-4" />
                Edit Request
              </Button>
            </Link>
          )}
          {/* Pay with MoMo Button - Shows when invoice is ready or JCR is added */}
          {(request.status === 'sent_to_accounts' || 
            request.status === 'invoice_generated' ||
            request.status === 'Sent_to_accounts' ||
            request.status === 'Invoice Generated' ||
            hasJcrEstimate) && 
            request.invoice?.id && (
            <Button 
              variant="default" 
              className="bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-600 hover:to-amber-700 text-white shadow-lg"
              onClick={() => setShowPaymentDialog(true)}
            >
              <span className="mr-2">💰</span>
              Pay with MoMo
            </Button>
          )}
          {/* Generate Estimate Button - Marketing Staff who are assigned */}
          {canGenerateEstimate && !request.has_estimate && (
            <Link href={`/dashboard/estimates/generate?pestRequestId=${request.id}`}>
              <Button variant="default" className="bg-green-600 hover:bg-green-700">
                <FileCheck className="mr-2 h-4 w-4" />
                Generate Estimate
              </Button>
            </Link>
          )}
          {/* Assign Button - Marketing Head Only (not for regional requests viewed by HO marketing head) */}
          {(normalizedRole === "marketing-head" || normalizedRole === "marketing-head-office") && !isViewOnly && !isHeadOfficeMarketingOnly && (
            <Button variant="default" onClick={handleAssignClick}>
              <UserPlus className="mr-2 h-4 w-4" />
              Assign
            </Button>
          )}
          {canClaim && !isViewOnly ? (
            <Button onClick={handleClaim} disabled={claiming}>
              <Lock className="mr-2 h-4 w-4" />
              Claim Request
            </Button>
          ) : null}
          {canRelease && !isViewOnly ? (
            <Button onClick={handleRelease} disabled={claiming} variant="outline">
              <Unlock className="mr-2 h-4 w-4" />
              Release Request
            </Button>
          ) : null}
          {canDelete() && !isViewOnly && (
            <Button variant="destructive" onClick={handleDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          )}
        </div>
      </div>

      {/* Final Estimate Alert - JCR Already Generated */}
      {hasJcrEstimate && (
        <Card className="border-purple-500/50 bg-purple-500/10">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-purple-600 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-purple-900 dark:text-purple-100">Final Estimate Completed</p>
                <p className="text-sm text-purple-800 dark:text-purple-200 mt-1">
                  A final estimate with JCR has been generated for this request.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="bg-white/50 dark:bg-black/20 rounded-lg p-3 border border-purple-200 dark:border-purple-700">
                    <p className="text-xs text-purple-700 dark:text-purple-300 mb-1 font-medium">Estimate Number</p>
                    <p className="text-sm font-bold text-purple-900 dark:text-purple-100">
                      {request?.estimate?.estimate_number || 'N/A'}
                    </p>
                  </div>
                  <div className="bg-white/50 dark:bg-black/20 rounded-lg p-3 border border-purple-200 dark:border-purple-700">
                    <p className="text-xs text-purple-700 dark:text-purple-300 mb-1 font-medium">JCR Number</p>
                    <p className="text-sm font-bold text-purple-900 dark:text-purple-100">
                      {request?.estimate?.jcr_number || 'Processing'}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-purple-700 dark:text-purple-300 mt-3">
                  This request is now complete and no additional estimates can be generated. For any modifications, please contact the Accounts Department.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Required Alert - For assigned marketing staff */}
      {canGenerateEstimate && !hasJcrEstimate && (
        <Card className="border-green-500/50 bg-green-500/10">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <FileCheck className="h-5 w-5 text-green-600 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-green-900 dark:text-green-100">Action Required: Generate Draft Estimate</p>
                <p className="text-sm text-green-800 dark:text-green-200 mt-1">
                  This pest request has been assigned to you. Click the "Generate Estimate" button above to create a draft estimate for submission to the Head Office Marketing Head for review and approval.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Warning: Request is being worked on by management */}
      {request?.assigned_to && !canGenerateEstimate && normalizedRole !== "marketing-head" && normalizedRole !== "marketing-head-office" && (
        <Card className="border-blue-500/50 bg-blue-500/10">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-blue-900 dark:text-blue-100">
                  {isMarketing && request.assigned_to !== user?.id 
                    ? "View-Only: Assigned to Another Staff Member" 
                    : "Request Being Worked On"}
                </p>
                <p className="text-sm text-blue-800 dark:text-blue-200 mt-1">
                  {isMarketing && request.assigned_to !== user?.id ? (
                    <>
                      This request has been assigned to {request.assigned_to_user?.full_name || 'another marketing staff member'}. 
                      You can view this request for reference, but only the assigned staff member can generate estimates or make changes. 
                      If you need to work on this request, please contact the Marketing Head to have it reassigned.
                    </>
                  ) : (
                    <>
                      This request has been assigned to our Marketing team and is currently being worked on by management. 
                      {request.assigned_to_user && ` Assigned to: ${request.assigned_to_user.full_name}.`}
                      {' '}Deletion and editing are not permitted while work is in progress. For assistance, please contact the Marketing Department.
                    </>
                  )}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* View-only warning for head office */}
      {isViewOnly && (
        <Card className="border-amber-500/50 bg-amber-500/10">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
              <div>
                <p className="font-medium text-amber-900 dark:text-amber-100">View Only Mode</p>
                <p className="text-sm text-amber-800 dark:text-amber-200 mt-1">
                  {hasBeenDealtWith
                    ? `This request has already been dealt with. An estimate (${request?.estimate?.estimate_number || 'N/A'}${request?.estimate?.jcr_number ? `, JCR: ${request.estimate.jcr_number}` : ''}) has been generated. You can view and print but cannot make changes.`
                    : isHeadOfficeMarketingOnly && isRequestFromNonHeadOffice
                    ? `This request is from ${request?.location?.name || 'a regional location'}. Head office marketing staff can view and print but cannot work on requests from other locations.`
                    : "This request has been claimed by another regional marketing officer. You can view but not edit this request."}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Status and Priority */}
      <div className="flex gap-4">
        <Card className="flex-1">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Status</p>
                <Badge className={getStatusColor(request.status)}>
                  {request.status === "hod-approved" ? "HOD Approved" : (request.status || "Pending")}
                </Badge>
              </div>
              <CheckCircle2 className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card className="flex-1">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Priority</p>
                <Badge className={getPriorityColor(request.priority)}>{request.priority || "Medium"}</Badge>
              </div>
              <AlertCircle className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Request Information */}
      <Card>
        <CardHeader>
          <CardTitle>Request Information</CardTitle>
          <CardDescription>Details about the pest control service request</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <FileText className="h-4 w-4" />
                <span>Services Count</span>
              </div>
              <p className="font-medium">
                {Array.isArray(request.services) ? `${request.services.length} service(s)` : "N/A"}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span>Location</span>
              </div>
              <p className="font-medium">
                {request.is_from_non_staff 
                  ? (request.assigned_location?.name || request.custom_location_name || "Not assigned")
                  : (request.location?.name || request.requested_by_user?.locations?.name || "N/A")}
              </p>
              {(request.is_from_non_staff 
                ? request.assigned_location?.region 
                : (request.location?.region || request.requested_by_user?.locations?.region)) && (
                <p className="text-sm text-muted-foreground">
                  {request.is_from_non_staff 
                    ? request.assigned_location.region 
                    : (request.location?.region || request.requested_by_user?.locations?.region)}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <User className="h-4 w-4" />
                <span>Requested By</span>
              </div>
              <p className="font-medium">{request.requested_by_user?.full_name || "N/A"}</p>
              {request.requested_by_user?.email && (
                <p className="text-sm text-muted-foreground">{request.requested_by_user.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>Created Date</span>
              </div>
              <p className="font-medium">{new Date(request.created_at).toLocaleDateString()}</p>
              <p className="text-sm text-muted-foreground">{new Date(request.created_at).toLocaleTimeString()}</p>
            </div>

            {request.assigned_to && request.assigned_to_user && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <UserPlus className="h-4 w-4" />
                  <span>Assigned To</span>
                </div>
                <p className="font-medium">{request.assigned_to_user.full_name}</p>
                {request.assigned_to_user.email && (
                  <p className="text-xs text-muted-foreground">{request.assigned_to_user.email}</p>
                )}
              </div>
            )}
          </div>

          {/* Services Requested - Enhanced Professional Display */}
          {Array.isArray(request.services) && request.services.length > 0 && (
            <>
              <Separator />
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-green-500/10 rounded-lg">
                      <FileText className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold">Services Requested</h3>
                      <p className="text-xs text-muted-foreground">
                        {request.services.length} {request.services.length === 1 ? 'service' : 'services'} selected
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-sm font-semibold px-3 py-1">
                    {request.services.length} Total
                  </Badge>
                </div>
                <div className="grid gap-3">
                  {request.services.map((service: any, index: number) => {
                    const serviceName = service?.pest_service_types?.service_name || service?.custom_service_name || "Unknown Service"
                    const isCustom = !service?.pest_service_types?.service_name
                    
                    return (
                      <div 
                        key={service.id || index} 
                        className="group relative flex items-start gap-4 p-4 rounded-xl bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border-2 border-green-200/50 dark:border-green-800/50 hover:border-green-400 dark:hover:border-green-600 transition-all duration-200 shadow-sm hover:shadow-md"
                      >
                        {/* Number Badge */}
                        <div className="flex-shrink-0">
                          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-green-600 text-white font-bold text-sm shadow-md">
                            {index + 1}
                          </div>
                        </div>
                        
                        {/* Service Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-base font-bold text-foreground leading-tight">
                                  {serviceName}
                                </h4>
                                {isCustom && (
                                  <Badge variant="outline" className="text-xs bg-amber-500/10 text-amber-700 border-amber-300">
                                    🔧 Custom
                                  </Badge>
                                )}
                              </div>
                              {service?.pest_service_types?.id && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  Service ID: <span className="font-mono">{service.pest_service_types.id}</span>
                                </p>
                              )}
                            </div>
                            {service.quantity && (
                              <div className="flex-shrink-0 text-right">
                                <div className="px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-200 dark:border-blue-800">
                                  <p className="text-xs text-muted-foreground mb-0.5">Quantity</p>
                                  <p className="text-lg font-bold text-blue-600 dark:text-blue-400">
                                    {service.quantity}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                          
                          {/* Notes Section */}
                          {service.notes && (
                            <div className="mt-3 pt-3 border-t border-green-200/50 dark:border-green-800/50">
                              <div className="flex items-start gap-2">
                                <FileText className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                                <div className="flex-1">
                                  <p className="text-xs font-semibold text-muted-foreground mb-1">Additional Notes:</p>
                                  <p className="text-sm text-foreground/90 leading-relaxed">{service.notes}</p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                        
                        {/* Check Icon */}
                        <div className="flex-shrink-0">
                          <CheckCircle2 className="h-6 w-6 text-green-600 group-hover:scale-110 transition-transform duration-200" />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          )}

          <Separator />

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileText className="h-4 w-4" />
              <span>Description</span>
            </div>
            <p className="text-sm leading-relaxed">{request.description || "No description provided"}</p>
          </div>

          {request.assigned_to_user && (
            <>
              <Separator />
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <User className="h-4 w-4" />
                  <span>Assigned To</span>
                </div>
                <p className="font-medium">{request.assigned_to_user.full_name}</p>
                {request.assigned_to_user.email && (
                  <p className="text-sm text-muted-foreground">{request.assigned_to_user.email}</p>
                )}
              </div>
            </>
          )}

          {request.assigned_location && (
            <>
              <Separator />
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>Assigned Regional Office</span>
                </div>
                <p className="font-medium">{request.assigned_location.name}</p>
                {request.assigned_location.region && (
                  <p className="text-sm text-muted-foreground">{request.assigned_location.region}</p>
                )}
              </div>
            </>
          )}

          {/* Claimed Status - For non-staff requests */}
          {request.is_from_non_staff && request.claimed_by_user && (
            <>
              <Separator />
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Lock className="h-4 w-4" />
                  <span>Claimed By</span>
                </div>
                <p className="font-medium">{request.claimed_by_user.full_name}</p>
                {request.claimed_at && (
                  <p className="text-sm text-muted-foreground">
                    Claimed on {new Date(request.claimed_at).toLocaleString()}
                  </p>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Non-Staff Request Information */}
      {request.is_from_non_staff && (
        <Card>
          <CardHeader>
            <CardTitle>Non-Staff Request Details</CardTitle>
            <CardDescription>Additional information provided by the non-staff requester</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {request.requester_email && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Requester Email</p>
                  <p className="font-medium">{request.requester_email}</p>
                </div>
              )}
              {request.custom_location_name && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Facility Name</p>
                  <p className="font-medium">{request.custom_location_name}</p>
                </div>
              )}
              {request.facility_type && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Facility Type</p>
                  <p className="font-medium capitalize">{request.facility_type}</p>
                </div>
              )}
              {request.number_of_rooms && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Number of Rooms</p>
                  <p className="font-medium">{request.number_of_rooms}</p>
                </div>
              )}
            </div>

            {(request.gps_latitude || request.gps_longitude) && (
              <>
                <Separator />
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">GPS Coordinates</p>
                  <p className="font-medium">
                    {request.gps_latitude && `Latitude: ${request.gps_latitude}`}
                    {request.gps_longitude && (request.gps_latitude ? " | " : "")}
                    {request.gps_longitude && `Longitude: ${request.gps_longitude}`}
                  </p>
                </div>
              </>
            )}

            {request.assigned_location && (
              <>
                <Separator />
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Assigned Regional Office</p>
                  <p className="font-medium">{request.assigned_location.name}</p>
                  {request.assigned_location.region && (
                    <p className="text-sm text-muted-foreground">{request.assigned_location.region}</p>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Estimate & Payment Information (For Non-Staff Users) */}
      {request.is_from_non_staff && normalizedRole === 'client' && (
        <>
          {request.estimate && (
            <Card className="border-blue-500/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-600" />
                  Your Estimate & Payment
                </CardTitle>
                <CardDescription>
                  {request.invoice 
                    ? "Your invoice is ready for payment"
                    : "Estimate prepared by our marketing team"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      {request.invoice ? "Invoice Number" : "Estimate Number"}
                    </p>
                    <p className="font-medium">
                      {request.invoice?.invoice_number || request.estimate.estimate_number}
                    </p>
                  </div>
                  {request.estimate?.jcr_number && (
                    <div className="space-y-2">
                      <p className="text-sm text-muted-foreground">JCR Number</p>
                      <p className="font-medium text-purple-600 dark:text-purple-400">
                        {request.estimate.jcr_number}
                      </p>
                    </div>
                  )}
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Total Amount</p>
                    <p className="font-medium text-xl">
                      GHS {(request.invoice?.total_amount || request.estimate.total_amount || 0).toFixed(2)}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Status</p>
                    <Badge className={request.invoice?.status === 'paid' 
                      ? "bg-green-500/10 text-green-700" 
                      : "bg-blue-500/10 text-blue-700"}>
                      {request.invoice?.status === 'paid' 
                        ? 'Paid' 
                        : request.invoice 
                        ? 'Awaiting Payment' 
                        : request.estimate?.jcr_number 
                        ? 'Final Estimate (JCR Generated)'
                        : 'Estimate Generated'}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Created Date</p>
                    <p className="font-medium">
                      {new Date(request.invoice?.created_at || request.estimate.created_at || Date.now()).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                
                <Separator />
                
                {request.invoice && request.invoice.status !== 'paid' ? (
                  <div className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950 dark:to-blue-950 rounded-lg p-4 border border-green-200 dark:border-green-800">
                    <p className="text-sm font-medium text-green-900 dark:text-green-100 mb-2">
                      Pay with Mobile Money
                    </p>
                    <p className="text-xs text-green-700 dark:text-green-300 mb-4">
                      Make a secure payment using MTN Mobile Money, Vodafone Cash, or AirtelTigo Money
                    </p>
                    <Button 
                      className="w-full sm:w-auto bg-green-600 hover:bg-green-700"
                      onClick={() => setShowPaymentDialog(true)}
                    >
                      <FileText className="mr-2 h-4 w-4" />
                      Pay via Mobile Money - GHS {(request.invoice.total_amount || 0).toFixed(2)}
                    </Button>
                  </div>
                ) : request.invoice?.status === 'paid' ? (
                  <div className="bg-green-50 dark:bg-green-950 rounded-lg p-4 border border-green-200 dark:border-green-800">
                    <p className="text-sm font-medium text-green-900 dark:text-green-100 mb-2">
                      ✓ Payment Complete
                    </p>
                    <p className="text-xs text-green-700 dark:text-green-300">
                      Your payment has been received. Thank you for your business!
                    </p>
                  </div>
                ) : (
                  <div className="bg-muted/50 rounded-lg p-4">
                    <p className="text-sm text-muted-foreground mb-2">Awaiting Invoice</p>
                    <p className="text-xs text-muted-foreground mb-4">
                      Your estimate has been prepared. Once approved and converted to an invoice by our accounts team, you'll be able to make payment via Mobile Money.
                    </p>
                    <Button disabled className="w-full sm:w-auto bg-transparent" variant="outline">
                      <FileText className="mr-2 h-4 w-4" />
                      Invoice Generation Pending
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
          
          {!request.estimate && (
            <Card className="border-amber-500/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                  Request Under Review
                </CardTitle>
                <CardDescription>Your pest control request is being processed</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Our marketing team is reviewing your request. You'll receive an estimate shortly. 
                  Once the estimate is generated, you'll be able to view the cost breakdown and make payment via Mobile Money.
                </p>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Estimate & JCR Information (For Staff Users) */}
      {request.estimate && normalizedRole !== 'client' && (
        <Card className="border-purple-500/50 bg-gradient-to-br from-purple-50/50 to-blue-50/50 dark:from-purple-950/20 dark:to-blue-950/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-purple-600" />
              Estimate & JCR Information
            </CardTitle>
            <CardDescription>
              Generated estimate details for this pest control request
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground font-medium">Estimate Number</p>
                <p className="text-lg font-bold text-purple-600 dark:text-purple-400">
                  {request.estimate.estimate_number || 'N/A'}
                </p>
              </div>
              {request.estimate.jcr_number && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground font-medium">JCR Number</p>
                  <p className="text-lg font-bold text-green-600 dark:text-green-400">
                    {request.estimate.jcr_number}
                  </p>
                </div>
              )}
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground font-medium">Total Amount</p>
                <p className="text-xl font-bold text-blue-600 dark:text-blue-400">
                  GHS {(request.estimate.total_amount || 0).toFixed(2)}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground font-medium">Status</p>
                <Badge className={
                  request.estimate.status === 'approved' 
                    ? "bg-green-500/10 text-green-700 dark:text-green-400" 
                    : request.estimate.status === 'draft'
                    ? "bg-gray-500/10 text-gray-700 dark:text-gray-400"
                    : "bg-blue-500/10 text-blue-700 dark:text-blue-400"
                }>
                  {request.estimate.jcr_number 
                    ? 'Final (JCR Generated)' 
                    : request.estimate.status?.toUpperCase() || 'DRAFT'}
                </Badge>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground font-medium">Created Date</p>
                <p className="font-medium">
                  {new Date(request.estimate.created_at).toLocaleDateString()}
                </p>
              </div>
              {request.estimate.ready_for_accounts && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground font-medium">Accounts Status</p>
                  <Badge className="bg-purple-500/10 text-purple-700 dark:text-purple-400">
                    Ready for Accounts
                  </Badge>
                </div>
              )}
            </div>
            
            {request.invoice && (
              <>
                <Separator />
                <div className="bg-green-50 dark:bg-green-950/30 rounded-lg p-4 border border-green-200 dark:border-green-800">
                  <p className="text-sm font-semibold text-green-900 dark:text-green-100 mb-3">
                    Invoice Generated
                  </p>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div>
                      <p className="text-xs text-green-700 dark:text-green-300 mb-1">Invoice Number</p>
                      <p className="text-sm font-bold text-green-900 dark:text-green-100">
                        {request.invoice.invoice_number}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-green-700 dark:text-green-300 mb-1">Payment Status</p>
                      <Badge className={request.invoice.status === 'paid'
                        ? "bg-green-600/20 text-green-800 dark:text-green-200"
                        : "bg-amber-500/20 text-amber-800 dark:text-amber-200"
                      }>
                        {request.invoice.status?.toUpperCase() || 'PENDING'}
                      </Badge>
                    </div>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Client Information */}
      {request.client && (
        <Card>
          <CardHeader>
            <CardTitle>Client Information</CardTitle>
            <CardDescription>Details about the client for this request</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Client Name</p>
                <p className="font-medium">{request.client.name}</p>
              </div>
              {request.client.email && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{request.client.email}</p>
                </div>
              )}
              {request.client.phone && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{request.client.phone}</p>
                </div>
              )}
              {request.client.address && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Address</p>
                  <p className="font-medium">{request.client.address}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Assignment Dialog */}
      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Assign Pest Request</DialogTitle>
            <DialogDescription>
              Select one or more marketing staff members to assign this request to. Pest requests support multiple assignments.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Staff Selection */}
            <div className="space-y-3">
              <Label>Select Staff Members</Label>
              {marketingStaff.length === 0 ? (
                <p className="text-sm text-muted-foreground">No marketing staff available for assignment.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto border rounded-md p-4">
                  {marketingStaff.map((staff) => (
                    <div key={staff.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`staff-${staff.id}`}
                        checked={selectedStaff.includes(staff.id)}
                        onCheckedChange={() => toggleStaffSelection(staff.id)}
                      />
                      <label
                        htmlFor={`staff-${staff.id}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer flex-1"
                      >
                        {staff.full_name || staff.email}
                        {staff.role_name && (
                          <span className="ml-2 text-xs text-muted-foreground">({staff.role_name})</span>
                        )}
                      </label>
                    </div>
                  ))}
                </div>
              )}
              {selectedStaff.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {selectedStaff.length} staff member(s) selected
                </p>
              )}
            </div>

            {/* Assignment Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Assignment Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any special instructions or notes for the assigned staff..."
                value={assignmentNotes}
                onChange={(e) => setAssignmentNotes(e.target.value)}
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAssignDialog(false)} disabled={assigning}>
              Cancel
            </Button>
            <Button onClick={handleAssign} disabled={assigning || selectedStaff.length === 0}>
              {assigning ? "Assigning..." : "Assign Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MoMo Payment Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pay with Mobile Money</DialogTitle>
            <DialogDescription>
              Complete your payment securely using Mobile Money
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="bg-blue-50 dark:bg-blue-950 rounded-lg p-4 mb-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Amount to Pay:</span>
                <span className="text-2xl font-bold text-blue-600">
                  GHS {(request?.invoice?.total_amount || 0).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="momo-provider">Select Provider</Label>
              <Select value={momoProvider} onValueChange={(value: any) => setMomoProvider(value)}>
                <SelectTrigger id="momo-provider">
                  <SelectValue placeholder="Select your mobile money provider" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mtn">MTN Mobile Money</SelectItem>
                  <SelectItem value="vodafone">Vodafone Cash</SelectItem>
                  <SelectItem value="airteltigo">AirtelTigo Money</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone-number">Phone Number</Label>
              <Input
                id="phone-number"
                type="tel"
                placeholder="e.g., 0244123456"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                maxLength={10}
              />
              <p className="text-xs text-muted-foreground">
                Enter the phone number registered with your mobile money account
              </p>
            </div>

            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              The external Kowri marketplace option is temporarily unavailable for merchant 6119. Please use the direct phone prompt in this dialog.
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" disabled>
              Marketplace Unavailable
            </Button>
            <Button variant="outline" onClick={() => setShowPaymentDialog(false)} disabled={processing}>
              Cancel
            </Button>
            <Button 
              onClick={handleMoMoPayment} 
              disabled={processing || !phoneNumber}
              className="bg-green-600 hover:bg-green-700"
            >
              {processing ? "Processing..." : "Initiate Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
