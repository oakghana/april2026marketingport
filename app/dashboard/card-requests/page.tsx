"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Plus, CreditCard, Eye, Pencil, Download, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"
import { buildBusinessCardPDFData, generateBusinessCardPDF } from "@/lib/pdf-templates"

interface CardRequest {
  id: string
  request_number?: string
  card_type: string
  purpose: string
  amount: number
  status: string
  created_at: string
  requested_by: string
  hod_approved?: boolean | null
  employee_name?: string
  job_title?: string
  department?: string
  quantity?: string
  phone?: string
  email?: string
  urgency?: string
  design_notes?: string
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

export default function CardRequestsPage() {
  const { user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const [requests, setRequests] = useState<CardRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<"assigned" | "all">("all")

  // Check if user is regular marketing staff (not head)
  const isRegularMarketingStaff = user?.role_name === "marketing-staff" || 
                                   user?.role_name === "marketing-staff-ho" ||
                                   user?.role_name === "regional-marketing"

  useEffect(() => {
    fetchRequests()
  }, [viewMode])

  const fetchRequests = async () => {
    try {
      console.log("[Card Requests Page] Fetching card requests...", { viewMode, userId: user?.id })
      // Build URL with assignedOnly parameter
      const assignedOnly = isRegularMarketingStaff && viewMode === "assigned"
      const url = `/api/card-requests?userId=${user?.id || ''}&assignedOnly=${assignedOnly}`
      const response = await fetch(url)
      console.log("[Card Requests Page] Response status:", response.status)
      
      if (response.ok) {
        const data = await response.json()
        console.log("[Card Requests Page] Response data:", data)
        
        const requests = Array.isArray(data) ? data : data.data || []
        console.log("[Card Requests Page] Processed requests:", requests.length, "items")
        
        // Log each request ID for debugging
        requests.forEach((req: CardRequest, index: number) => {
          console.log(`[Card Requests Page] Request ${index + 1} ID:`, req.id, "Type:", req.card_type)
        })
        
        setRequests(requests)
      } else {
        const error = await response.json().catch(() => ({}))
        console.error("[Card Requests Page] Error response:", error)
      }
    } catch (error) {
      console.error("[Card Requests Page] Error fetching card requests:", error)
    } finally {
      setLoading(false)
    }
  }

  // Check if user can delete a card request (only if not approved by HOD)
  const canDeleteRequest = (request: CardRequest) => {
    if (!user) return false
    
    // Admins and marketing heads can delete any non-approved request
    if (["admin", "marketing-head", "marketing-head-office", "director"].includes(user.role_name)) {
      return !request.hod_approved
    }
    
    // Users can only delete their own non-approved requests
    return request.requested_by === user.id && !request.hod_approved
  }

  // Check if user can edit a card request
  const canEditRequest = (request: CardRequest) => {
    if (!user) {
      console.log("[Can Edit] No user logged in")
      return false
    }
    
    // Can't edit if already HOD approved
    if (request.hod_approved) {
      console.log("[Can Edit] Request HOD approved, cannot edit")
      return false
    }
    
    // Admins and marketing heads can edit any request
    if (["admin", "marketing-head", "marketing-head-office", "director"].includes(user.role_name)) {
      console.log("[Can Edit] User is admin/marketing-head, can edit")
      return true
    }
    
    // Users can only edit their own requests if still pending
    const canEdit = request.requested_by === user.id && request.status === "pending"
    console.log("[Can Edit] Staff check - requested_by:", request.requested_by, "user.id:", user.id, "status:", request.status, "canEdit:", canEdit)
    return canEdit
  }

  const handleDelete = async (requestId: string) => {
    if (!window.confirm("Delete this card request? Approved requests cannot be removed.")) {
      return
    }

    try {
      const response = await fetch(`/api/card-requests/${requestId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        const body = await response.json().catch(() => ({ error: "Unable to delete request" }))
        throw new Error(body.error || "Unable to delete request")
      }

      toast({ 
        title: "Request deleted", 
        description: "The card request was successfully removed." 
      })
      
      setRequests((prev) => prev.filter((req) => req.id !== requestId))
    } catch (error: any) {
      toast({
        title: "Delete failed",
        description: error?.message || "This request could not be deleted. It may already be approved.",
        variant: "destructive",
      })
    }
  }

  const handleDownloadPDF = async (requestId: string) => {
    try {
      // Find the request in the list
      const request = requests.find(r => r.id === requestId)
      if (!request) {
        toast({
          title: "Error",
          description: "Request not found",
          variant: "destructive",
        })
        return
      }

      const pdfData = buildBusinessCardPDFData(request)
      const htmlContent = generateBusinessCardPDF(pdfData)
      const printWindow = window.open("", "_blank")
      if (printWindow) {
        printWindow.document.write(htmlContent)
        printWindow.document.close()
        printWindow.focus()
        setTimeout(() => {
          printWindow.print()
        }, 250)
      }

      toast({
        title: "PDF Generated",
        description: "The PDF will open in a new window for printing",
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
          <p className="text-muted-foreground">Loading card requests...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Business Card Requests</h1>
          <p className="text-muted-foreground">Manage and track business card requests</p>
        </div>
        <div className="flex items-center gap-3">
          {/* View Toggle for Marketing Staff */}
          {isRegularMarketingStaff && (
            <div className="flex items-center gap-2 bg-muted rounded-md p-1">
              <Button
                variant={viewMode === "assigned" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("assigned")}
              >
                My Assigned
              </Button>
              <Button
                variant={viewMode === "all" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("all")}
              >
                All Requests
              </Button>
            </div>
          )}
          <Button onClick={() => router.push("/dashboard/card-requests/new")}>
            <Plus className="mr-2 h-4 w-4" />
            New Card Request
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {isRegularMarketingStaff && viewMode === "assigned" ? "My Assigned Card Requests" : "All Card Requests"}
          </CardTitle>
          <CardDescription>
            {requests.length} {requests.length === 1 ? "request" : "requests"} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <div className="text-center py-12">
              <CreditCard className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <h3 className="mt-4 text-lg font-semibold">No card requests</h3>
              <p className="text-muted-foreground">Get started by creating a new card request.</p>
              <Button className="mt-4" onClick={() => router.push("/dashboard/card-requests/new")}>
                <Plus className="mr-2 h-4 w-4" />
                Create Card Request
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Card Type</TableHead>
                  <TableHead>Purpose</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell className="font-medium">
                      {request.card_type.charAt(0).toUpperCase() + request.card_type.slice(1)}
                    </TableCell>
                    <TableCell className="max-w-xs truncate">{request.purpose}</TableCell>
                    <TableCell className="font-mono">{formatCurrency(request.amount)}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{request.employee_name || "Not provided"}</div>
                        <div className="text-xs text-muted-foreground">{request.job_title || request.email || ""}</div>
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(request.status)}</TableCell>
                    <TableCell>{format(new Date(request.created_at), "PP")}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" title="View Details" asChild>
                          <Link href={`/dashboard/card-requests/${request.id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>

                        {canEditRequest(request) && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            title="Edit Request"
                            onClick={(e) => {
                              console.log("[Card List] Edit button clicked for ID:", request.id, "Type:", typeof request.id)
                              console.log("[Card List] Full request object:", request)
                              // Let the Link handle navigation
                            }}
                            asChild
                          >
                            <Link href={`/dashboard/card-requests/${request.id}/edit`}>
                              <Pencil className="h-4 w-4" />
                            </Link>
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          size="sm"
                          title="Download PDF"
                          onClick={() => handleDownloadPDF(request.id)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>

                        {canDeleteRequest(request) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Delete Request"
                            onClick={() => handleDelete(request.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
