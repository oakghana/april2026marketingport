"use client"

import { Suspense, useState, useEffect, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

// Force dynamic rendering for this page
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, Plus, Trash2, Save, Send, Loader2, AlertTriangle, User } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"
import EstimateEmailDialog from "@/components/estimates/EstimateEmailDialog"
import { normalizeRoleName } from "@/lib/roles"
import { formatAmount } from "@/lib/format-currency"

interface ChemicalItem {
  id?: string
  chemical_id: string
  chemical_name: string
  quantity: number
  unit: string
  unit_cost: number
  total_cost: number
  against: string
}

interface PestRequest {
  id: string
  request_number: string
  service_type: string
  client_name: string
  client_email: string
  client_phone: string
  location_id: string
  location_name: string
  business_name: string
  status: string
  director_approved: boolean
  ready_for_estimates: boolean
  team_approved: boolean
  assigned_to?: string | null
  requested_by?: string | null
  description?: string
  priority?: string
  ho_marketing_requires_approval?: boolean
  ho_marketing_approval_status?: string
  // Requester information from requested_by_user
  requested_by_user?: {
    full_name: string
    email: string
    phone?: string
    rank?: string
    ranks?: { rank_name: string }
    departments?: { name: string }
  }
  // Location information
  location?: {
    name: string
    region?: string
    type?: string
  }
  // Services
  services?: Array<{
    id: string
    pest_service_types?: { service_name: string }
    custom_service_name?: string
    quantity: number
    notes?: string
  }>
}

function GenerateEstimateContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pestRequestId = searchParams.get("pestRequestId")
  const estimateId = searchParams.get("estimateId")
  const { toast } = useToast()
  const { user } = useAuth()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [pestRequest, setPestRequest] = useState<PestRequest | null>(null)
  const [chemicals, setChemicals] = useState<any[]>([])
  const [showEmailDialog, setShowEmailDialog] = useState(false)
  const [createdEstimateId, setCreatedEstimateId] = useState<string | null>(null)

  // Estimate fields
  const [jcrNumber, setJcrNumber] = useState("")
  const [discountPercentage, setDiscountPercentage] = useState(0)
  const [commissionRate, setCommissionRate] = useState(0)
  const [notes, setNotes] = useState("")
  const [chemicalItems, setChemicalItems] = useState<ChemicalItem[]>([])
  const [jobDescriptions, setJobDescriptions] = useState<string[]>([])

  // Editable client fields
  const [clientEmail, setClientEmail] = useState("")
  const [clientPhone, setClientPhone] = useState("")

  // Workflow states
  const [isHeadOffice, setIsHeadOffice] = useState(false)
  const [isRegional, setIsRegional] = useState(false)
  const [canGenerateEstimate, setCanGenerateEstimate] = useState(false)
  const [requiresDiscountApproval, setRequiresDiscountApproval] = useState(false)
  const [estimateStatus, setEstimateStatus] = useState<string>("draft")
  const [isApproved, setIsApproved] = useState(false)
  const [permissionError, setPermissionError] = useState<string | null>(null)
  const [isModuleHead, setIsModuleHead] = useState(false)
  const [isAssigned, setIsAssigned] = useState(false)
  const [canSelfAssign, setCanSelfAssign] = useState(false)
  const [selfAssigning, setSelfAssigning] = useState(false)
  const [isHOMarketingStaff, setIsHOMarketingStaff] = useState(false)
  const permissionNotifiedRef = useRef(false)

  // Load pest request and chemicals
  useEffect(() => {
    async function loadData() {
      try {
        // Load chemicals list
        const chemResponse = await fetch("/api/chemicals")
        const chemResult = await chemResponse.json()
        console.log("[Estimate Gen] Chemicals API response:", chemResult)
        if (chemResult.success) {
          console.log("[Estimate Gen] Loaded chemicals:", chemResult.data?.length || 0)
          setChemicals(chemResult.data || [])
        } else {
          console.error("[Estimate Gen] Failed to load chemicals:", chemResult.error)
        }

        const normalizedRole = normalizeRoleName(user?.role_name)
        const moduleHeadRoles = new Set(["marketing-head", "marketing-head-office"])
        const generalHeadOfficeStaffRoles = new Set(["marketing-staff", "marketing-staff-ho"])
        const isModuleHead = moduleHeadRoles.has(normalizedRole)
        const isGeneralHeadOfficeStaff = generalHeadOfficeStaffRoles.has(normalizedRole)
        const isHOMarketingStaff = normalizedRole === "marketing-staff-ho"
        const isHeadOfficeUser =
          isModuleHead || isGeneralHeadOfficeStaff || (user?.location_type || "").toLowerCase() === "head-office"

        // Load pest request if generating from pest request
        if (pestRequestId) {
          const reqResponse = await fetch(`/api/pest-requests/${pestRequestId}`)
          const reqResult = await reqResponse.json()
          if (reqResult.success) {
            const request = reqResult.data
            setPestRequest(request)

            // Initialize editable client fields
            setClientEmail(request.client_email || "")
            setClientPhone(request.client_phone || "")

            setIsHeadOffice(isHeadOfficeUser)
            setIsRegional(!isHeadOfficeUser)
            setIsHOMarketingStaff(isHOMarketingStaff)

            // Check permission using the permission check API
            const permResponse = await fetch(`/api/pest-requests/${pestRequestId}/check-estimate-permission`)
            const permResult = await permResponse.json()

            if (permResult.success) {
              const perm = permResult.data
              setCanGenerateEstimate(perm.can_generate)
              setIsModuleHead(perm.is_module_head || false)
              setIsAssigned(perm.is_assigned || false)
              setCanSelfAssign(perm.is_module_head && !perm.is_assigned)

              if (!perm.can_generate) {
                setPermissionError(perm.reason || "You cannot generate an estimate for this request")

                // Show special alert if estimate already exists
                if (perm.existing_estimate_id && perm.existing_estimate_number) {
                  toast({
                    title: "⚠️ Estimate Already Exists",
                    description: `An estimate (#${perm.existing_estimate_number}) has already been generated for this pest request. Duplicate estimates are not allowed.`,
                    variant: "destructive",
                  })
                }
              } else {
                setPermissionError(null)
              }
            } else {
              // Fallback to old logic if permission check fails
              const assignedToCurrentUser = request.assigned_to && user?.id ? request.assigned_to === user.id : false

              if (isHeadOfficeUser) {
                if (!assignedToCurrentUser) {
                  const message = isModuleHead
                    ? "Assign this request to yourself before generating an estimate."
                    : "You are not assigned to this request and therefore cannot generate an estimate."
                  setPermissionError(message)
                  setCanGenerateEstimate(false)
                  setCanSelfAssign(isModuleHead)
                } else {
                  // ✅ FIX: Assigned users can generate estimates (no Director approval required)
                  setPermissionError(null)
                  setCanGenerateEstimate(true)
                }
              } else {
                setPermissionError(null)
                setCanGenerateEstimate(true)
              }
            }
          }
        }

        // Load existing estimate if editing
        if (estimateId) {
          console.log("[Estimate Gen] Loading existing estimate:", estimateId)
          const estResponse = await fetch(`/api/pest-control-estimates/${estimateId}`)
          const estResult = await estResponse.json()

          console.log("[Estimate Gen] Estimate load result:", {
            success: estResult.success,
            hasData: !!estResult.data,
            error: estResult.error,
          })

          if (estResult.success) {
            const estimate = estResult.data

            console.log("[Estimate Gen] Loaded estimate data:", {
              id: estimate.id,
              jcr_number: estimate.jcr_number,
              prepared_by: estimate.prepared_by,
              current_user: user?.id,
            })

            // CRITICAL: When editing an existing estimate, check permissions
            const isCreator = estimate.prepared_by === user?.id
            const isMarketingHead = isModuleHead || normalizedRole === "hod" || normalizedRole === "marketing-head"
            const canEditAnyEstimate = isMarketingHead || normalizedRole === "admin" || normalizedRole === "director"

            // Marketing heads can edit ANY estimate from their module
            if (!isCreator && !canEditAnyEstimate) {
              setPermissionError("Only the creator, marketing heads, or admins can edit estimates.")
              setCanGenerateEstimate(false)
            } else {
              // User is creator or has admin rights - allow editing
              setPermissionError(null)
              setCanGenerateEstimate(true)

              setJcrNumber(estimate.jcr_number || "")
              setDiscountPercentage(estimate.discount_percentage || 0)
              setCommissionRate(estimate.commission_rate || estimate.commission_percentage || 0)
              setNotes(estimate.notes || "")
              setChemicalItems(estimate.chemicals_used || [])
              setJobDescriptions(estimate.job_descriptions || [])
              setClientEmail(estimate.client_email || "")
              setClientPhone(estimate.client_phone || "")

              // Load pest request info for display
              if (estimate.pest_request_id) {
                const reqResponse = await fetch(`/api/pest-requests/${estimate.pest_request_id}`)
                const reqResult = await reqResponse.json()
                if (reqResult.success) {
                  setPestRequest(reqResult.data)
                }
              }
            }
          } else {
            setPermissionError("Estimate not found")
            setCanGenerateEstimate(false)
          }
        }
      } catch (error) {
        console.error("Error loading data:", error)
        toast({
          title: "Error",
          description: "Failed to load data",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [pestRequestId, estimateId, toast, user])

  useEffect(() => {
    if (permissionError && !permissionNotifiedRef.current) {
      toast({
        title: "Action not allowed",
        description: permissionError,
        variant: "destructive",
      })
      permissionNotifiedRef.current = true
    }
  }, [permissionError, toast])

  // Auto-populate chemical items from pest request services
  useEffect(() => {
    // Only auto-populate if:
    // 1. We have a pest request with services
    // 2. We're not editing an existing estimate
    // 3. Chemical items haven't been populated yet
    // 4. Chemicals list has been loaded
    if (
      pestRequest?.services &&
      pestRequest.services.length > 0 &&
      !estimateId &&
      chemicalItems.length === 0 &&
      chemicals.length > 0
    ) {
      console.log("[Estimate Gen] Auto-populating chemicals from services:", pestRequest.services)
      console.log("[Estimate Gen] Available chemicals:", chemicals)

      const autoChemicalItems: ChemicalItem[] = pestRequest.services.map((service: any) => {
        const serviceName = service.pest_service_types?.service_name || service.custom_service_name || "Unknown Service"

        // Try to find matching chemical by name (case-insensitive partial match)
        const matchingChemical = chemicals.find(
          (chem) =>
            chem.name.toLowerCase().includes(serviceName.toLowerCase()) ||
            serviceName.toLowerCase().includes(chem.name.toLowerCase()),
        )

        if (matchingChemical) {
          console.log(`[Estimate Gen] Matched "${serviceName}" to chemical "${matchingChemical.name}"`)
          const chemicalRate = matchingChemical.rate_per_unit || matchingChemical.rate || 0
          return {
            chemical_id: matchingChemical.id,
            chemical_name: matchingChemical.name,
            quantity: service.quantity || 1,
            unit: matchingChemical.unit_of_measure || "litres",
            unit_cost: chemicalRate,
            total_cost: (service.quantity || 1) * chemicalRate,
            against: serviceName,
          }
        } else {
          console.log(`[Estimate Gen] No chemical match found for "${serviceName}" - manual selection required`)
          return {
            chemical_id: "",
            chemical_name: serviceName,
            quantity: service.quantity || 1,
            unit: "litres",
            unit_cost: 0,
            total_cost: 0,
            against: serviceName,
          }
        }
      })

      setChemicalItems(autoChemicalItems)

      const matchedCount = autoChemicalItems.filter((item) => item.chemical_id).length
      const unmatchedCount = autoChemicalItems.length - matchedCount

      toast({
        title: "Line Items Auto-Populated",
        description:
          matchedCount > 0
            ? `${matchedCount} chemical(s) auto-matched. ${unmatchedCount > 0 ? `${unmatchedCount} require manual selection.` : ""}`
            : `${autoChemicalItems.length} line items added - please select chemicals manually`,
      })
    }
  }, [pestRequest, estimateId, chemicalItems.length, chemicals, toast])

  // Check if discount/commission requires approval
  useEffect(() => {
    const totalDiscountCommission = discountPercentage + commissionRate
    setRequiresDiscountApproval(totalDiscountCommission > 10)
  }, [discountPercentage, commissionRate])

  const addChemicalItem = () => {
    setChemicalItems([
      ...chemicalItems,
      {
        chemical_id: "",
        chemical_name: "",
        quantity: 1,
        unit: "litres",
        unit_cost: 0,
        total_cost: 0,
        against: "",
      },
    ])
  }

  const removeChemicalItem = (index: number) => {
    setChemicalItems(chemicalItems.filter((_, i) => i !== index))
  }

  const updateChemicalItem = (index: number, field: keyof ChemicalItem, value: any) => {
    const updated = [...chemicalItems]
    updated[index] = { ...updated[index], [field]: value }

    // Auto-populate chemical details when chemical is selected
    if (field === "chemical_id") {
      const chemical = chemicals.find((c) => c.id === value)
      if (chemical) {
        const chemicalRate = chemical.rate_per_unit || chemical.rate || 0
        updated[index].chemical_name = chemical.name
        updated[index].unit = chemical.unit_of_measure || "litres"
        updated[index].unit_cost = chemicalRate
        // Auto-calculate total cost with new unit cost
        updated[index].total_cost = updated[index].quantity * chemicalRate
      }
    }

    // Calculate total cost when quantity or unit_cost changes
    if (field === "quantity" || field === "unit_cost") {
      updated[index].total_cost = updated[index].quantity * updated[index].unit_cost
    }

    setChemicalItems(updated)
  }

  const calculateSubtotal = () => {
    return chemicalItems.reduce((sum, item) => sum + item.total_cost, 0)
  }

  const calculateDiscount = () => {
    return calculateSubtotal() * (discountPercentage / 100)
  }

  const calculateCommission = () => {
    return (calculateSubtotal() - calculateDiscount()) * (commissionRate / 100)
  }

  const calculateTotal = () => {
    return calculateSubtotal() - calculateDiscount() + calculateCommission()
  }

  // Check if approval is required based on discount/commission thresholds
  const requiresApproval = () => {
    return discountPercentage > 11 || commissionRate > 11
  }

  const requiresHoMarketingApproval = () => {
    return pestRequest?.ho_marketing_requires_approval === true
  }

  const isHoMarketingApproved = () => {
    return pestRequest?.ho_marketing_approval_status === "approved"
  }

  const handleGenerateEstimate = async (sendToNextLevel = false) => {
    // Validation
    // JCR is only required if:
    // 1. Sending to next level (accounts/hod), OR
    // 2. Estimate was approved and we're updating it
    const jcrRequired = sendToNextLevel && (isRegional || isHeadOffice) && isHoMarketingApproved() // Only required after HO marketing approval for regional/HO

    if (jcrRequired && !jcrNumber.trim()) {
      toast({
        title: "Validation Error",
        description: "JCR Number is required after HO Marketing approval before sending to accounts.",
        variant: "destructive",
      })
      return
    }

    // For HO marketing staff sending to HO Head
    if (sendToNextLevel && isHOMarketingStaff && requiresHoMarketingApproval() && !isHoMarketingApproved()) {
      // Just save as draft and send to HO head
    } else if (sendToNextLevel && (isRegional || isHeadOffice)) {
      // For regional/HO sending to accounts
      if (!jcrNumber.trim()) {
        toast({
          title: "Validation Error",
          description: "JCR Number is required to send to Accounts.",
          variant: "destructive",
        })
        return
      }
    }

    if (chemicalItems.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please add at least one chemical/service item",
        variant: "destructive",
      })
      return
    }

    // Check all items have required fields
    for (let i = 0; i < chemicalItems.length; i++) {
      const item = chemicalItems[i]
      if (!item.chemical_id || !item.quantity || !item.unit_cost) {
        toast({
          title: "Validation Error",
          description: `Item ${i + 1} is incomplete. Please fill all required fields.`,
          variant: "destructive",
        })
        return
      }
    }

    setSaving(true)
    try {
      const payload = {
        pest_request_id: pestRequestId,
        jcr_number: jcrNumber,
        client_name: pestRequest?.client_name,
        client_email: clientEmail || pestRequest?.client_email,
        client_phone: clientPhone || pestRequest?.client_phone,
        business_name: pestRequest?.business_name,
        discount_percentage: discountPercentage,
        commission_rate: commissionRate,
        total_cost: calculateTotal(),
        chemicals_used: chemicalItems,
        notes,
        job_descriptions: jobDescriptions,
        is_head_office: isHeadOffice,
        requires_discount_approval: requiresDiscountApproval,
        // Workflow specific flags
        sent_to_regional_hod: isRegional && sendToNextLevel,
        sent_to_accounts: isHeadOffice && sendToNextLevel,
        // Status logic
        status: estimateId
          ? undefined // Let backend determine status if editing
          : sendToNextLevel
            ? isHOMarketingStaff && requiresHoMarketingApproval() && !isHoMarketingApproved()
              ? "pending_ho_marketing_approval" // For HO marketing staff sending to their head
              : isRegional && requiresDiscountApproval // Regional with high discount/commission
                ? "pending_management_approval"
                : isRegional // Regional without high discount/commission
                  ? "sent_to_regional_accounts"
                  : isHeadOffice && requiresDiscountApproval // HO with high discount/commission
                    ? "pending_director_approval"
                    : isHeadOffice // HO without high discount/commission
                      ? "sent_to_accounts"
                      : "draft" // Default if none of the above
            : "draft", // Default if not sending to next level

        // Explicitly pass HO marketing status if applicable
        ho_marketing_approval_status:
          isHOMarketingStaff && requiresHoMarketingApproval() && !isHoMarketingApproved()
            ? "pending" // Mark as pending for the HO Marketing Head
            : estimateId
              ? undefined
              : null, // Handle editing or new drafts
      }

      const url = estimateId ? `/api/pest-control-estimates/${estimateId}` : "/api/pest-control-estimates"

      const method = estimateId ? "PATCH" : "POST"

      console.log("[Estimate Gen] Saving estimate:", {
        method,
        url,
        estimateId,
        payloadStatus: payload.status,
        hasJCR: !!payload.jcr_number,
        chemicalsCount: payload.chemicals_used?.length || 0,
      })

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const result = await response.json()

      console.log("[Estimate Gen] Save result:", {
        success: result.success,
        error: result.error,
        hasData: !!result.data,
      })

      if (result.success) {
        const savedEstimateId = result.data?.id || estimateId // Use existing estimateId if editing

        // Handle email dialog for drafts
        if (!sendToNextLevel && savedEstimateId) {
          setCreatedEstimateId(savedEstimateId)
          setShowEmailDialog(true)
          return // Don't navigate yet
        }

        // Navigation after successful submission/save
        if (savedEstimateId) {
          const successMessage = sendToNextLevel
            ? isHOMarketingStaff && requiresHoMarketingApproval() && !isHoMarketingApproved()
              ? "Estimate draft sent to Head Office Marketing for review."
              : isRegional && requiresDiscountApproval
                ? "Estimate sent for management approval."
                : isRegional && !requiresDiscountApproval
                  ? "Estimate sent to Regional Accounts successfully."
                  : isHeadOffice && requiresDiscountApproval
                    ? "Estimate sent for director approval."
                    : isHeadOffice && !requiresDiscountApproval
                      ? "Estimate sent to Accounts successfully."
                      : "Estimate saved successfully."
            : "Estimate saved as draft."

          toast({
            title: "Success",
            description: successMessage,
          })
          router.push("/dashboard/estimates")
        } else {
          // Should not happen if success is true, but as a fallback
          router.push("/dashboard/estimates")
        }
      } else {
        // Handle specific approval error responses
        if (result.requires_approval) {
          toast({
            title: "Approval Required",
            description: result.error || "This estimate requires approval before JCR can be added or sent forward.",
            variant: "destructive",
          })
          return
        }
        throw new Error(result.error || "Failed to generate estimate")
      }
    } catch (error) {
      console.error("Error generating estimate:", error)
      // Handle fetch errors that might contain approval information
      if (error instanceof Error && error.message.includes("403")) {
        toast({
          title: "Action Forbidden",
          description:
            "Your current action is not permitted. Please check if approval is required or if you have the correct permissions.",
          variant: "destructive",
        })
      } else {
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to generate estimate",
          variant: "destructive",
        })
      }
    } finally {
      setSaving(false)
    }
  }

  const handleSelfAssign = async () => {
    if (!pestRequestId) return

    setSelfAssigning(true)
    try {
      const response = await fetch(`/api/pest-requests/${pestRequestId}/self-assign`, {
        method: "POST",
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Request Assigned",
          description: "You have successfully assigned this request to yourself. You can now generate an estimate.",
        })

        // Reload the page to update permission status
        window.location.reload()
      } else {
        throw new Error(result.error || "Failed to assign request")
      }
    } catch (error) {
      console.error("Error self-assigning:", error)
      toast({
        title: "Assignment Failed",
        description: error instanceof Error ? error.message : "Failed to assign request to yourself",
        variant: "destructive",
      })
    } finally {
      setSelfAssigning(false)
    }
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (isHeadOffice && permissionError) {
    return (
      <div className="p-6 space-y-4">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Permission Denied:</strong> {permissionError}
          </AlertDescription>
        </Alert>

        {canSelfAssign && (
          <Card>
            <CardHeader>
              <CardTitle>Module Head Override</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                As a marketing module head, you can assign this request to yourself to work on it. Once assigned, you'll
                be able to generate estimates for this request.
              </p>
              <Button onClick={handleSelfAssign} disabled={selfAssigning}>
                {selfAssigning ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Assigning...
                  </>
                ) : (
                  "Assign to Myself & Continue"
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  // Show permission error if user cannot generate estimate
  if (!canGenerateEstimate) {
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {permissionError || "You do not have permission to generate an estimate for this request."}
          </AlertDescription>
        </Alert>
        <div className="mt-4">
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-semibold">
              {estimateId
                ? requiresHoMarketingApproval() && !isHoMarketingApproved()
                  ? "Edit Draft Estimate - Awaiting HO Marketing Approval"
                  : isHoMarketingApproved() && !jcrNumber.trim()
                    ? "Add JCR Number to Approved Estimate"
                    : "Edit Estimate"
                : "Draft Pest Estimate"}
            </h1>
            <div className="flex items-center gap-2 mt-1">
              {pestRequest && (
                <p className="text-sm text-muted-foreground">
                  For Request: {pestRequest.request_number} - {pestRequest.service_type}
                </p>
              )}
              <Badge variant={isHeadOffice ? "default" : "secondary"}>
                {isHeadOffice ? "Head Office" : "Regional"}
              </Badge>
              {requiresHoMarketingApproval() && !isHoMarketingApproved() && (
                <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-200">
                  HO Marketing Approval Pending
                </Badge>
              )}
              {isHoMarketingApproved() && !jcrNumber.trim() && (
                <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
                  Approved - Add JCR
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Workflow Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Workflow Information
            <Badge variant="outline">{isHeadOffice ? "Head Office Process" : "Regional Process"}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <Label className="font-medium">Current Process:</Label>
              <p className="text-muted-foreground">
                {isHeadOffice
                  ? requiresHoMarketingApproval() && !isHoMarketingApproved()
                    ? "Generate estimate → Send to HO Marketing Head for approval → Add JCR → Send to Accounts"
                    : isHoMarketingApproved()
                      ? "Add JCR → Send to Accounts"
                      : "Generate estimate → Send to Accounts (with approval if discount/commission > 10%)"
                  : "Generate estimate → Send to Regional Accounts (with approval if discount/commission > 10%)"}
              </p>
            </div>
            <div>
              <Label className="font-medium">Edit Restrictions:</Label>
              <p className="text-muted-foreground">
                You cannot edit figures from the original pest request. Only add JCR data, discount, and commission.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Discount/Commission Alert */}
      {requiresDiscountApproval && isRegional && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Management Approval Required:</strong> Discount ({discountPercentage}%) and/or Commission (
            {commissionRate}%) exceeds 10% limit. This estimate will be sent to management for approval before
            proceeding to accounts.
          </AlertDescription>
        </Alert>
      )}
      {requiresDiscountApproval && isHeadOffice && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Management Approval Required:</strong> Discount ({discountPercentage}%) and/or Commission (
            {commissionRate}%) exceeds 10% limit. This estimate will require director approval before proceeding to
            accounts.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6">
        {/* Request & Client Information Card */}
        {pestRequest && (
          <Card>
            <CardHeader>
              <CardTitle>Request Information (View-Only - For Chemical Assignment Reference)</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Use this information to help determine appropriate chemicals and quantities for the estimate
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Requester Information */}
              {pestRequest.requested_by_user && (
                <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                  <h4 className="font-semibold mb-3 text-sm flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Staff Requester Information
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <Label className="text-sm text-muted-foreground">Name</Label>
                      <p className="font-medium">{pestRequest.requested_by_user.full_name || "N/A"}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Email</Label>
                      <p className="font-medium text-sm break-all">{pestRequest.requested_by_user.email || "N/A"}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Phone</Label>
                      <p className="font-medium">{pestRequest.requested_by_user.phone || "N/A"}</p>
                    </div>
                    {pestRequest.requested_by_user.ranks && (
                      <div>
                        <Label className="text-sm text-muted-foreground">Rank</Label>
                        <p className="font-medium">{pestRequest.requested_by_user.ranks.rank_name || "N/A"}</p>
                      </div>
                    )}
                    {pestRequest.requested_by_user.departments && (
                      <div>
                        <Label className="text-sm text-muted-foreground">Department</Label>
                        <p className="font-medium">{pestRequest.requested_by_user.departments.name || "N/A"}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Client/Business Information */}
              <div className="bg-muted/20 p-4 rounded-lg border border-border">
                <h4 className="font-semibold mb-3 text-sm">Client/Business Details</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <Label className="text-sm text-muted-foreground">Business/Client Name</Label>
                    <p className="font-medium">{pestRequest.business_name || pestRequest.client_name || "N/A"}</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Contact Email</Label>
                    <Input
                      type="email"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="Enter email address"
                      className="h-9 text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Contact Phone</Label>
                    <Input
                      type="tel"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="Enter phone number"
                      className="h-9 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Service & Location Information */}
              <div className="bg-muted/20 p-4 rounded-lg border border-border">
                <h4 className="font-semibold mb-3 text-sm">Service Details</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <Label className="text-sm text-muted-foreground">Service Location</Label>
                    <p className="font-medium">
                      {pestRequest.location?.name || pestRequest.location_name || "N/A"}
                      {pestRequest.location?.region && (
                        <span className="text-sm text-muted-foreground ml-1">({pestRequest.location.region})</span>
                      )}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Service Type</Label>
                    <p className="font-medium">{pestRequest.service_type || "N/A"}</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Priority</Label>
                    <Badge variant={pestRequest.priority === "high" ? "destructive" : "outline"} className="mt-1">
                      {pestRequest.priority || "Medium"}
                    </Badge>
                  </div>
                  <div className="col-span-2 md:col-span-3">
                    <Label className="text-sm text-muted-foreground">Description</Label>
                    <p className="text-sm mt-1">{pestRequest.description || "No description provided"}</p>
                  </div>
                </div>
              </div>

              {/* Requested Services */}
              {pestRequest.services && pestRequest.services.length > 0 && (
                <div className="bg-amber-50 dark:bg-amber-950/20 p-4 rounded-lg border border-amber-200 dark:border-amber-800">
                  <h4 className="font-semibold mb-3 text-sm">Requested Pest Control Services</h4>
                  <div className="space-y-2">
                    {pestRequest.services.map((service, idx) => (
                      <div key={service.id} className="flex items-center justify-between text-sm">
                        <span className="font-medium">
                          {idx + 1}.{" "}
                          {service.pest_service_types?.service_name || service.custom_service_name || "Service"}
                        </span>
                        <span className="text-muted-foreground">
                          Qty: {service.quantity || 1}
                          {service.notes && <span className="ml-2">({service.notes})</span>}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="text-sm text-blue-900 dark:text-blue-100">
                  <strong>Note:</strong> All fields above are read-only and provided to help the marketing team
                  determine appropriate chemical types and quantities based on the requester's needs, facility details,
                  and requested services.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Approval Required Alert */}
        {requiresApproval() && (
          <Alert className="border-orange-200 bg-orange-50 text-orange-800">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <div className="font-medium">Management Approval Required</div>
              <p className="mt-1 text-sm">
                Discount and/or commission exceeds the 10% threshold. This estimate requires management approval before
                JCR can be added or sent to accounts.
              </p>
              <div className="mt-2 text-sm">
                <div>
                  • Discount: <strong>{discountPercentage}%</strong>{" "}
                  {discountPercentage > 10 && <span className="text-red-600 font-semibold">(Exceeds 10% limit)</span>}
                </div>
                <div>
                  • Commission: <strong>{commissionRate}%</strong>{" "}
                  {commissionRate > 10 && <span className="text-red-600 font-semibold">(Exceeds 10% limit)</span>}
                </div>
              </div>
              <p className="mt-2 text-sm">
                <strong>Workflow:</strong> Save as Draft → Management Approval → Add JCR → Send to{" "}
                {isRegional ? "Regional Accounts" : "Accounts"}
              </p>
            </AlertDescription>
          </Alert>
        )}

        {/* JCR & Estimate Details */}
        <Card>
          <CardHeader>
            <CardTitle>JCR & Estimate Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="jcrNumber">
                  JCR Number <span className="text-red-500">*</span>
                  {requiresHoMarketingApproval() && !isHoMarketingApproved() && (
                    <span className="ml-2 text-blue-600 text-sm">⚠️ HO Marketing Approval Required</span>
                  )}
                  {isHoMarketingApproved() && !jcrNumber.trim() && (
                    <span className="ml-2 text-green-600 text-sm">✅ Approved - Add JCR Now</span>
                  )}
                  {requiresApproval() &&
                    !isApproved && ( // For discount/commission > 10%
                      <span className="ml-2 text-orange-600 text-sm">⚠️ Requires Management Approval</span>
                    )}
                </Label>
                <Input
                  id="jcrNumber"
                  value={jcrNumber}
                  onChange={(e) => setJcrNumber(e.target.value)}
                  placeholder={
                    isHoMarketingApproved()
                      ? "✅ Approved - Enter JCR Number to proceed"
                      : requiresHoMarketingApproval()
                        ? "Optional for now - required after HO Marketing approval"
                        : "Required after approval / sending to accounts"
                  }
                  disabled={!isHoMarketingApproved()}
                  className={
                    !isHoMarketingApproved()
                      ? "border-gray-300 bg-gray-50"
                      : isHoMarketingApproved()
                        ? "border-green-300 bg-green-50"
                        : ""
                  }
                  required={isHoMarketingApproved()}
                />
                {requiresHoMarketingApproval() && !isHoMarketingApproved() && (
                  <p className="text-sm text-blue-600">
                    JCR is optional for now - required after Head Office Marketing approval
                  </p>
                )}
                {isHoMarketingApproved() && !jcrNumber.trim() && (
                  <p className="text-sm text-green-600 font-semibold">
                    ✅ Estimate approved! Please add JCR number to send to accounts
                  </p>
                )}
                {requiresApproval() &&
                  !isApproved && ( // For discount/commission > 10%
                    <p className="text-sm text-orange-600">JCR can only be added after management/director approval</p>
                  )}
              </div>
              <div>
                <Label htmlFor="discount">Discount Percentage (%)</Label>
                <Input
                  id="discount"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={discountPercentage}
                  onChange={(e) => setDiscountPercentage(Number.parseFloat(e.target.value) || 0)}
                  placeholder="0.0"
                  className={discountPercentage > 10 ? "border-amber-500" : ""}
                />
                {discountPercentage > 10 && (
                  <p className="text-xs text-amber-600 mt-1 font-semibold">
                    ⚠ Exceeds 10% - Requires Management Approval
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="commission">Commission Rate (%)</Label>
                <Input
                  id="commission"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={commissionRate}
                  onChange={(e) => setCommissionRate(Number.parseFloat(e.target.value) || 0)}
                  placeholder="0.0"
                  className={commissionRate > 10 ? "border-amber-500" : ""}
                />
                {commissionRate > 10 && (
                  <p className="text-xs text-amber-600 mt-1 font-semibold">
                    ⚠ Exceeds 10% - Requires Management Approval
                  </p>
                )}
              </div>
            </div>

            <div>
              <Label htmlFor="notes">Notes / Additional Information</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Enter any additional notes or special instructions"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Job Descriptions */}
        <Card>
          <CardHeader>
            <CardTitle>Job Descriptions</CardTitle>
            <p className="text-sm text-muted-foreground">
              Select the types of pest control services that will be performed
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {["SPRAYING", "FOGGING", "FUMIGATION", "DERRATING", "TERMITE CONTROL"].map((job) => (
                <div key={job} className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    id={`job-${job}`}
                    checked={jobDescriptions.includes(job)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setJobDescriptions([...jobDescriptions, job])
                      } else {
                        setJobDescriptions(jobDescriptions.filter((j) => j !== job))
                      }
                    }}
                    className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <Label htmlFor={`job-${job}`} className="text-sm font-medium cursor-pointer">
                    {job}
                  </Label>
                </div>
              ))}
            </div>
            {jobDescriptions.length > 0 && (
              <p className="mt-3 text-sm text-green-600">
                ✓ {jobDescriptions.length} job type{jobDescriptions.length > 1 ? "s" : ""} selected
              </p>
            )}
          </CardContent>
        </Card>

        {/* Chemical Items */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Chemical / Service Items</CardTitle>
              <Button onClick={addChemicalItem} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Item
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {chemicalItems.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>No items added yet. Click "Add Item" to get started.</p>
              </div>
            ) : (
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Chemical/Service</TableHead>
                      <TableHead>Against</TableHead>
                      <TableHead className="w-24">Quantity</TableHead>
                      <TableHead className="w-24">Unit</TableHead>
                      <TableHead className="w-32">Unit Cost (GHS)</TableHead>
                      <TableHead className="w-32">Total (GHS)</TableHead>
                      <TableHead className="w-16">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {chemicalItems.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Select
                            value={item.chemical_id}
                            onValueChange={(value) => updateChemicalItem(index, "chemical_id", value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select chemical" />
                            </SelectTrigger>
                            <SelectContent>
                              {chemicals.map((chem) => (
                                <SelectItem key={chem.id} value={chem.id}>
                                  {chem.name} - GHS {formatAmount(chem.rate_per_unit || chem.rate || 0)} per{" "}
                                  {chem.unit_of_measure || "unit"}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Input
                            value={item.against}
                            onChange={(e) => updateChemicalItem(index, "against", e.target.value)}
                            placeholder="Against what"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.quantity}
                            onChange={(e) =>
                              updateChemicalItem(index, "quantity", Number.parseFloat(e.target.value) || 0)
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            value={item.unit}
                            onChange={(e) => updateChemicalItem(index, "unit", e.target.value)}
                            placeholder="Unit"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unit_cost}
                            onChange={(e) =>
                              updateChemicalItem(index, "unit_cost", Number.parseFloat(e.target.value) || 0)
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{formatAmount(item.total_cost)}</div>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeChemicalItem(index)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cost Summary */}
        {chemicalItems.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Cost Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="font-medium">GHS {formatAmount(calculateSubtotal())}</span>
                </div>
                {discountPercentage > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount ({discountPercentage}%):</span>
                    <span>- GHS {formatAmount(calculateDiscount())}</span>
                  </div>
                )}
                {commissionRate > 0 && (
                  <div className="flex justify-between text-sm text-blue-600">
                    <span>Commission ({commissionRate}%):</span>
                    <span>+ GHS {formatAmount(calculateCommission())}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold pt-2 border-t">
                  <span>Total Amount:</span>
                  <span>GHS {formatAmount(calculateTotal())}</span>
                </div>
                {requiresDiscountApproval && (
                  <div className="text-xs text-amber-600 bg-amber-50 p-2 rounded mt-2">
                    ⚠ This estimate will require management approval before proceeding to accounts (discount and/or
                    commission {">"}10%)
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-4">
          <Button variant="outline" onClick={() => router.back()} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={() => handleGenerateEstimate(false)} disabled={saving} variant="secondary">
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                {estimateId ? "Save Changes" : "Save Draft"}
              </>
            )}
          </Button>
          {isHOMarketingStaff && requiresHoMarketingApproval() && !isHoMarketingApproved() ? (
            // HO Marketing Staff sending to HO Head
            <Button onClick={() => handleGenerateEstimate(true)} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send to Marketing Head
                </>
              )}
            </Button>
          ) : (isRegional || isHeadOffice) && (!requiresHoMarketingApproval() || isHoMarketingApproved()) ? (
            // Regional or HO (after HO approval) sending to accounts
            <Button
              onClick={() => handleGenerateEstimate(true)}
              disabled={saving || (requiresApproval() && !isApproved) || (isHoMarketingApproved() && !jcrNumber.trim())}
              title={
                requiresApproval() && !isApproved
                  ? "Approval required before sending to accounts"
                  : isHoMarketingApproved() && !jcrNumber.trim()
                    ? "JCR required after HO Marketing approval"
                    : ""
              }
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : requiresApproval() && !isApproved ? (
                <>
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  Approval Required
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  {isRegional ? "Send to Regional Accounts" : "Send to Accounts"}
                </>
              )}
            </Button>
          ) : (
            // Fallback for other scenarios (e.g., not HO/Regional, or HO approval not required)
            // This button might not be strictly necessary if the above logic covers all flows
            <Button variant="outline" disabled>
              {isRegional ? "Send to Regional Accounts" : "Send to Accounts"}
            </Button>
          )}
        </div>
      </div>

      {/* Email Dialog */}
      {showEmailDialog && createdEstimateId && pestRequest && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Estimate Created Successfully!</h3>
            <p className="text-muted-foreground mb-6">Would you like to send this estimate to the client via email?</p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowEmailDialog(false)
                  router.push("/dashboard/estimates")
                }}
                className="flex-1"
              >
                Skip for Now
              </Button>
              <EstimateEmailDialog
                estimateId={createdEstimateId}
                clientName={pestRequest.client_name}
                clientEmail={clientEmail || pestRequest.client_email}
                jcrNumber={jcrNumber}
                businessName={pestRequest.business_name}
                onEmailSent={() => {
                  setShowEmailDialog(false)
                  router.push("/dashboard/estimates")
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function GenerateEstimatePage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto" />
            <p className="text-muted-foreground">Loading estimate form...</p>
          </div>
        </div>
      }
    >
      <GenerateEstimateContent />
    </Suspense>
  )
}
