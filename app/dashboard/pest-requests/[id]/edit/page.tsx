"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Clock } from "lucide-react"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { PestControlFormV2 } from "@/components/requests/pest-control-form-v2"
import { NonStaffPestRequestForm } from "@/components/requests/non-staff-pest-form"
import { useParams } from "next/navigation"
import { useToast } from "@/hooks/use-toast"

export default function EditPestRequestPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const params = useParams()
  const { toast } = useToast()
  const [requestData, setRequestData] = useState<any>(null)
  const [canEdit, setCanEdit] = useState(false)
  const [loadingRequest, setLoadingRequest] = useState(true)

  useEffect(() => {
    if (!loading && !user) {
      router.push("/")
    }
  }, [user, loading, router])

  // Load request data to check permissions
  useEffect(() => {
    if (!user || !params.id) return

    const loadRequest = async () => {
      try {
        setLoadingRequest(true)
        const response = await fetch(`/api/pest-requests/${params.id}`)
        const result = await response.json()

        if (!result.success) {
          throw new Error(result.error || "Failed to load request")
        }

        const request = result.data
        setRequestData(request)

        // Check if user can edit this request
        const isOwner = request.requested_by === user.id
        const isMarketing = ["marketing", "Marketing Head", "Regional HOD"].includes(user.role_name)
        const isEditableStatus = ["pending", "hod-approved"].includes(request.status?.toLowerCase())

        // CRITICAL: Block editing if request has been assigned by marketing department
        if (request.has_marketing_assignment) {
          toast({
            title: "Cannot Edit - Request Assigned",
            description: "This request has been assigned by the marketing department and can no longer be edited. Please contact your marketing head for changes.",
            variant: "destructive",
          })
          router.push(`/dashboard/pest-requests/${params.id}`)
          return
        }

        if (!isEditableStatus) {
          toast({
            title: "Cannot Edit",
            description: "This request cannot be edited in its current status",
            variant: "destructive",
          })
          router.push(`/dashboard/pest-requests/${params.id}`)
          return
        }

        // Clients can only edit their own requests
        // Marketing can edit for assignment purposes but not client data
        const canUserEdit = isOwner || (isMarketing && isEditableStatus)
        setCanEdit(canUserEdit)

        if (!canUserEdit) {
          toast({
            title: "Access Denied", 
            description: "You don't have permission to edit this request",
            variant: "destructive",
          })
          router.push("/dashboard/pest-requests")
          return
        }

      } catch (error) {
        console.error("Error loading request:", error)
        toast({
          title: "Error",
          description: "Failed to load request details",
          variant: "destructive", 
        })
        router.push("/dashboard/pest-requests")
      } finally {
        setLoadingRequest(false)
      }
    }

    loadRequest()
  }, [user, params.id, router, toast])

  if (loading || loadingRequest) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Clock className="h-8 w-8 animate-spin mx-auto mb-2 text-muted-foreground" />
          <p className="text-muted-foreground">Loading request details...</p>
        </div>
      </div>
    )
  }

  if (!user || !requestData || !canEdit) {
    return null
  }

  // Check if this is a non-staff request OR if user is non-staff
  const isNonStaffRequest = requestData.is_from_non_staff
  const isNonStaffUser = user?.role_name === "non-staff"
  const useNonStaffForm = isNonStaffRequest || isNonStaffUser

  // Marketing users editing non-staff requests should see staff interface for assignments
  const isMarketingUser = ["marketing", "Marketing Head", "Regional HOD"].includes(user.role_name)
  const showStaffInterface = isMarketingUser && !isNonStaffUser

  // Determine if this is a non-staff-owned request
  const isClientRequest = requestData.requested_by === user.id && isNonStaffUser

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={`/dashboard/pest-requests/${params.id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {isClientRequest ? "Edit Your Service Request" : 
             useNonStaffForm && !showStaffInterface ? "Edit Service Request" : 
             "Edit Pest Control Request"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {isClientRequest ? "Update your pest control service request details" :
             useNonStaffForm && !showStaffInterface 
              ? "Update your pest control service request" 
              : isMarketingUser 
                ? "Review and manage this pest control request"
                : "Update your pest control service request"
            }
          </p>
        </div>
      </div>

      {/* For client users, show the form without additional card wrapper to match new request page */}
      {isClientRequest ? (
        <NonStaffPestRequestForm editMode={true} requestId={params.id as string} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              {showStaffInterface ? "Request Management" : "Request Details"}
            </CardTitle>
            <CardDescription>
              {showStaffInterface 
                ? "Manage assignments and workflow for this request"
                : useNonStaffForm 
                  ? "Update the information for your service request"
                  : "Update the information for your pest control request"
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {useNonStaffForm && !showStaffInterface ? (
              <NonStaffPestRequestForm editMode={true} requestId={params.id as string} />
            ) : (
              <PestControlFormV2 editMode={true} requestId={params.id as string} />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
