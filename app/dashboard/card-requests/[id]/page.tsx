"use client"

import { use, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ArrowLeft, Pencil, Download, Printer, Trash2, UserPlus, UserMinus, Loader2, Filter, Search, ChevronLeft, ChevronRight } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"
import { useAuth } from "@/lib/auth-context"
import { buildBusinessCardPDFData, generateBusinessCardPDF } from "@/lib/pdf-templates"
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
  staff: {
    full_name: string
    email: string
    role: string
  }
}

interface CardRequest {
  id: string
  request_number?: string
  employee_name?: string
  job_title?: string
  department?: string
  quantity?: string
  phone?: string
  email?: string
  card_type: string
  urgency?: string
  purpose: string
  design_notes?: string
  amount: number
  status: string
  created_at: string
  requested_by: string
  hod_approved?: boolean | null
  requester?: {
    full_name: string
    email: string
    phone?: string
    rank?: string
    departments?: {
      name: string
    }
    locations?: {
      name: string
    }
  }
}

export default function CardRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const { toast } = useToast()
  const { user } = useAuth()
  const [request, setRequest] = useState<CardRequest | null>(null)
  const [loading, setLoading] = useState(true)
  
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

  const isHeadOfficeMarketingHead = ["marketing-head", "marketing-head-office"].includes(
    user?.role_name ?? ""
  )

  useEffect(() => {
    fetchRequest()
    fetchCurrentAssignment()
  }, [resolvedParams.id])

  const fetchRequest = async () => {
    try {
      console.log("[Card Detail Page] Fetching card request ID:", resolvedParams.id)
      const response = await fetch(`/api/card-requests/${resolvedParams.id}`)
      console.log("[Card Detail Page] Response status:", response.status)
      
      if (response.ok) {
        const data = await response.json()
        console.log("[Card Detail Page] Response data:", data)
        
        const cardRequest = data.data || data
        console.log("[Card Detail Page] Setting request:", cardRequest)
        setRequest(cardRequest)
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error("[Card Detail Page] Error response:", errorData)
        toast({
          title: "Error",
          description: errorData.error || "Failed to load card request",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("[Card Detail Page] Error fetching card request:", error)
      toast({
        title: "Error",
        description: "Failed to load card request",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchCurrentAssignment = async () => {
    try {
      const response = await fetch(`/api/card-requests/${resolvedParams.id}/assign`)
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
      if (effectiveLoc) {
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
        const mappedStaff = result.data
          .map((member: any) => {
            const id = member.profile_id || member.user_id
            if (!id) {
              return null
            }
            return {
              user_id: String(id),
              user_name: member.user_name || member.full_name || member.email,
              email: member.email || "",
              role: member.role_display_name || member.role || "Marketing",
              location: member.location || ""
            }
          })
          .filter(Boolean) as MarketingStaff[]

        setMarketingStaff(mappedStaff)
        setTotalStaff(result.total || 0)
        setHasMoreStaff(result.hasMore || false)
      } else {
        setMarketingStaff([])
        setTotalStaff(0)
        setHasMoreStaff(false)
      }
    } catch (error) {
      console.error("Error fetching marketing staff:", error)
      setMarketingStaff([])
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
    setSearchQuery("")
    setSearchInputValue("")
    setStaffOffset(0)
    fetchLocations()
    fetchMarketingStaff(undefined, true)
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

  // Re-fetch staff whenever selected location changes while dialog is open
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
      const response = await fetch(`/api/card-requests/${resolvedParams.id}/assign`, {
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
      await fetchRequest()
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
      const response = await fetch(`/api/card-requests/${resolvedParams.id}/assign`, {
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
      await fetchRequest()
    } catch (error: any) {
      toast({
        title: "Unassign Failed",
        description: error.message || "Could not unassign request",
        variant: "destructive"
      })
    }
  }

  const handleDelete = async () => {
    if (!window.confirm("Delete this card request?")) return

    try {
      const response = await fetch(`/api/card-requests/${resolvedParams.id}`, {
        method: "DELETE",
      })

      if (!response.ok) throw new Error("Failed to delete")

      toast({
        title: "Request deleted",
        description: "The card request was successfully removed.",
      })

      router.push("/dashboard/card-requests")
    } catch (error) {
      toast({
        title: "Delete failed",
        description: "Unable to delete this request",
        variant: "destructive",
      })
    }
  }

  const handleDownloadPDF = (mode: "print" | "download") => {
    if (!request) return

    try {
      const pdfData = buildBusinessCardPDFData(request)
      const htmlContent = generateBusinessCardPDF(pdfData)
      const printWindow = window.open("", "_blank")
      if (printWindow) {
        printWindow.document.write(htmlContent)
        printWindow.document.close()
        printWindow.focus()
        if (mode === "print") {
          setTimeout(() => {
            printWindow.print()
          }, 250)
        }
      }

      toast({
        title: mode === "print" ? "Printing" : "PDF Generated",
        description: mode === "print" 
          ? "The PDF will open in a new window for printing" 
          : "The PDF is ready for download",
      })
    } catch (error) {
      console.error("Error generating PDF:", error)
      toast({
        title: "PDF Generation Failed",
        description: "Unable to generate PDF. Please try again.",
        variant: "destructive",
      })
    }
  }

  const canEdit = () => {
    if (!user || !request) return false
    if (request.hod_approved) return false
    if (["admin", "marketing-head", "marketing-head-office", "director"].includes(user.role_name)) return true
    return request.requested_by === user.id && request.status === "pending"
  }

  const canDelete = () => {
    if (!user || !request) return false
    if (["admin", "marketing-head", "marketing-head-office", "director"].includes(user.role_name)) {
      return !request.hod_approved
    }
    return request.requested_by === user.id && !request.hod_approved
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pending: "secondary",
      approved: "default",
      rejected: "destructive",
      completed: "outline",
    }
    return <Badge variant={variants[status] || "secondary"}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-GH", {
      style: "currency",
      currency: "GHS",
    }).format(amount)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading card request...</p>
        </div>
      </div>
    )
  }

  if (!request) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-muted-foreground">Card request not found</p>
          <Button className="mt-4" onClick={() => router.push("/dashboard/card-requests")}>
            Back to Card Requests
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/card-requests">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Card Request Details</h1>
            <p className="text-muted-foreground">
              {request.request_number || `Request #${request.id.slice(0, 8)}`}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {/* Assignment buttons for Marketing Head at Head Office */}
          {isHeadOfficeMarketingHead && (
            <>
              {currentAssignment ? (
                <Button variant="outline" onClick={handleUnassign}>
                  <UserMinus className="mr-2 h-4 w-4" />
                  Unassign
                </Button>
              ) : (
                <Button variant="default" onClick={handleAssignClick}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Assign
                </Button>
              )}
            </>
          )}
          {canEdit() && (
            <Button variant="outline" onClick={() => router.push(`/dashboard/card-requests/${resolvedParams.id}/edit`)}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Button>
          )}
          {/* Dual Print/PDF Options for Staff vs Non-Staff */}
          {request.employee_name ? (
            <>
              <Button variant="outline" onClick={() => handleDownloadPDF("print")}>
                <Printer className="mr-2 h-4 w-4" />
                Print (Staff)
              </Button>
              <Button variant="secondary" onClick={() => handleDownloadPDF("download")}>
                <Download className="mr-2 h-4 w-4" />
                Download (Staff)
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => handleDownloadPDF("print")}>
                <Printer className="mr-2 h-4 w-4" />
                Print (Client)
              </Button>
              <Button variant="secondary" onClick={() => handleDownloadPDF("download")}>
                <Download className="mr-2 h-4 w-4" />
                Download (Client)
              </Button>
            </>
          )}
          {canDelete() && (
            <Button variant="destructive" onClick={handleDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Request Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Status</p>
              <div className="mt-1">{getStatusBadge(request.status)}</div>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Card Holder / Employee</p>
              <p className="font-medium">{request.employee_name || "Not specified"}</p>
              <p className="text-sm text-muted-foreground">{request.job_title || ""}</p>
              <p className="text-sm text-muted-foreground">{request.email || request.phone || ""}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Date Requested</p>
              <p className="font-medium">{format(new Date(request.created_at), "PPP")}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Estimated Cost</p>
              <p className="font-medium text-lg">{formatCurrency(request.amount)}</p>
            </div>
          </CardContent>
        </Card>

        {/* Assignment Display Card */}
        {currentAssignment && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-blue-600" />
                Assignment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 p-3">
                <p className="text-sm text-muted-foreground mb-1">Assigned To</p>
                <p className="font-semibold text-blue-900 dark:text-blue-100">
                  {currentAssignment.staff.full_name}
                </p>
                <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                  {currentAssignment.staff.email}
                </p>
                {currentAssignment.notes && (
                  <p className="text-sm text-blue-700 dark:text-blue-300 mt-3 italic border-t border-blue-200 dark:border-blue-800 pt-2">
                    Note: {currentAssignment.notes}
                  </p>
                )}
                <p className="text-xs text-muted-foreground mt-2">
                  Assigned on {format(new Date(currentAssignment.created_at), "PPp")}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Card Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Employee Name</p>
              <p className="font-medium">{request.employee_name || "Not specified"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Job Title</p>
              <p className="font-medium">{request.job_title || "Not specified"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Department</p>
              <p className="font-medium">{request.department || "Not specified"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Card Type</p>
              <p className="font-medium">{request.card_type}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Quantity</p>
              <p className="font-medium">{request.quantity || "Not specified"}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contact Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Phone</p>
              <p className="font-medium">{request.phone || "Not specified"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Email</p>
              <p className="font-medium">{request.email || "Not specified"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Urgency</p>
              <p className="font-medium">{request.urgency || "Not specified"}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Additional Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Purpose</p>
              <p className="font-medium">{request.purpose || "Not specified"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Design Notes</p>
              <p className="font-medium">{request.design_notes || "Not specified"}</p>
            </div>
            {request.hod_approved !== null && (
              <div>
                <p className="text-sm text-muted-foreground">HOD Approval</p>
                <Badge variant={request.hod_approved ? "default" : "destructive"}>
                  {request.hod_approved ? "Approved" : "Rejected"}
                </Badge>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Assignment Dialog */}
      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Assign Card Request</DialogTitle>
            <DialogDescription>
              Select one marketing staff member to assign this card request to.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Head Office Location Filter */}
            {isHeadOfficeMarketingHead && (
              <div className="space-y-2">
                <Label className="flex items-center gap-2"><Filter className="h-4 w-4" /> Filter by Location</Label>
                <div className="flex items-center gap-2">
                  <Select
                    value={selectedLocationId}
                    onValueChange={(val) => setSelectedLocationId(val)}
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
                  {selectedLocationId && (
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
