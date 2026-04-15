import { NextResponse } from "next/server"
import { getSupabaseAdminClient, createClient } from "@/lib/supabase/server"
import { sendEmail, getHODApprovalEmailHTML, getHODRejectionEmailHTML } from "@/lib/email-service"
import { fetchPestRequestServices, replacePestRequestServices, type ServiceInput } from "@/lib/pest-request-services"

const OPTIONAL_COLUMN_FALLBACKS: Record<string, string> = {
  contact_person: "client_contact",
  custom_client_name: "client_name",
}

const OPTIONAL_COLUMNS = Object.keys(OPTIONAL_COLUMN_FALLBACKS)

const applyOptionalColumnFallbacks = (payload: Record<string, any>) => {
  OPTIONAL_COLUMNS.forEach((column) => {
    if (Object.prototype.hasOwnProperty.call(payload, column)) {
      const fallbackField = OPTIONAL_COLUMN_FALLBACKS[column]
      if (!Object.prototype.hasOwnProperty.call(payload, fallbackField) || payload[fallbackField] == null) {
        payload[fallbackField] = payload[column]
      }
    }
  })
  return payload
}

const detectMissingOptionalColumn = (error: { message?: string; details?: string; hint?: string } | null) => {
  if (!error) return null
  const fields = [error.message, error.details, error.hint].filter(Boolean) as string[]
  for (const field of fields) {
    const lower = field.toLowerCase()
    const match = OPTIONAL_COLUMNS.find((column) => lower.includes(column))
    if (match) return match
  }
  return null
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()

    // Fetch base request without location joins to avoid ambiguity
    const { data: baseRequest, error: baseError } = await supabase
      .from("pest_requests")
      .select("*")
      .eq("id", id)
      .single()

    if (baseError) {
      console.error("[v0] Error fetching pest request:", baseError)
      return NextResponse.json({ success: false, error: baseError.message }, { status: 500 })
    }

    // Fetch related data separately
    // Note: pest_requests does NOT have department_id column (only custom_department_name)
    const [
      clientData,
      locationData,
      assignedLocationData,
      rankData,
      requestedByData,
      assignedToData,
      claimedByData,
      estimateData,
    ] = await Promise.all([
      baseRequest.client_id
        ? supabase.from("clients").select("name, email, phone, address").eq("id", baseRequest.client_id).single()
        : Promise.resolve({ data: null }),
      baseRequest.location_id
        ? supabase.from("locations").select("name, region, type").eq("id", baseRequest.location_id).single()
        : Promise.resolve({ data: null }),
      baseRequest.assigned_location_id
        ? supabase.from("locations").select("name, region").eq("id", baseRequest.assigned_location_id).single()
        : Promise.resolve({ data: null }),
      baseRequest.rank_id
        ? supabase.from("ranks").select("rank_name").eq("id", baseRequest.rank_id).single()
        : Promise.resolve({ data: null }),
      baseRequest.requested_by
        ? supabase
            .from("user_profiles")
            .select(`
        full_name, 
        email, 
        phone, 
        role_id,
        rank,
        location_id,
        ranks!user_profiles_rank_id_fkey(rank_name),
        departments!user_profiles_department_id_fkey(name),
        locations!user_profiles_location_id_fkey(name, region, type)
      `)
            .eq("id", baseRequest.requested_by)
            .single()
        : Promise.resolve({ data: null }),
      baseRequest.assigned_to
        ? supabase.from("user_profiles").select("full_name, email").eq("id", baseRequest.assigned_to).single()
        : Promise.resolve({ data: null }),
      baseRequest.claimed_by
        ? supabase.from("user_profiles").select("full_name, email").eq("id", baseRequest.claimed_by).single()
        : Promise.resolve({ data: null }),
      // Check if estimate exists for this pest request (with invoice and JCR info)
      supabase
        .from("estimates_table")
        .select(`
        id, 
        estimate_number, 
        created_at,
        total_amount,
        status,
        invoice_generated,
        jcr_number,
        ready_for_accounts,
        invoices!invoices_estimate_id_fkey(
          id,
          invoice_number,
          total_amount,
          status,
          created_at
        )
      `)
        .eq("pest_request_id", id)
        .single(),
    ])

    // Extract invoice from estimate if it exists
    const estimateWithInvoice = estimateData.data
    const services = await fetchPestRequestServices(supabase, id)
    const invoiceData = estimateWithInvoice?.invoices?.[0] || null

    // Check if request has been assigned by marketing department
    const { data: marketingAssignment } = await supabase
      .from("marketing_team_assignments")
      .select("id")
      .eq("pest_request_id", id)
      .eq("request_type", "pest")
      .limit(1)
      .maybeSingle()

    const enrichedData = {
      ...baseRequest,
      contact_person: baseRequest.contact_person || baseRequest.client_contact || null,
      custom_client_name: baseRequest.custom_client_name || baseRequest.client_name || null,
      description: baseRequest.service_description,
      client: clientData.data,
      location: locationData.data,
      assigned_location: assignedLocationData.data,
      rank: rankData.data,
      requested_by_user: requestedByData.data,
      assigned_to_user: assignedToData.data,
      claimed_by_user: claimedByData.data,
      services,
      estimate: estimateWithInvoice
        ? {
            ...estimateWithInvoice,
            invoices: undefined, // Remove nested array
            invoice: invoiceData, // Add single invoice object
          }
        : null,
      has_estimate: !!estimateData.data, // Boolean flag for quick check
      has_invoice: !!invoiceData, // Boolean flag for invoice
      invoice: invoiceData, // Direct invoice reference
      has_marketing_assignment: !!marketingAssignment, // CRITICAL: Blocks edit/delete if assigned
      // Computed fields for estimate generation
      client_name: clientData.data?.name || requestedByData.data?.full_name || baseRequest.custom_client_name || "N/A",
      client_email: clientData.data?.email || requestedByData.data?.email || baseRequest.requester_email || "N/A",
      client_phone: clientData.data?.phone || baseRequest.custom_client_phone || requestedByData.data?.phone || "N/A",
      business_name:
        clientData.data?.name || baseRequest.custom_client_name || requestedByData.data?.full_name || "N/A",
      location_name: locationData.data?.name || baseRequest.custom_location_name || "N/A",
    }

    console.log(`[Pest Request API] Request ${id} - Services count:`, services.length)

    return NextResponse.json({ success: true, data: enrichedData })
  } catch (error: any) {
    console.error("[v0] Error in pest request fetch:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const supabase = getSupabaseAdminClient()

    // Get authenticated user for HOD approval tracking
    const sessionSupabase = await createClient()
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    // Extract services from body
    const { services, ...rawRequestData } = body
    const requestData: Record<string, any> = { ...rawRequestData }
    if (Object.prototype.hasOwnProperty.call(requestData, "description")) {
      requestData.service_description = requestData.description
      delete requestData.description
    }
    if (Object.prototype.hasOwnProperty.call(requestData, "contact_person")) {
      requestData.client_contact = requestData.contact_person || null
    }

    const currentPayload = applyOptionalColumnFallbacks({ ...requestData })

    // Fetch existing request to check for status changes
    const { data: existingRequest, error: fetchError } = await supabase
      .from("pest_requests")
      .select(`
        *,
        requested_by_user:user_profiles!pest_requests_requested_by_fkey(
          full_name,
          email
        ),
        locations!pest_requests_location_id_fkey(
          name,
          type,
          region
        )
      `)
      .eq("id", id)
      .single()

    if (fetchError || !existingRequest) {
      console.error("[Pest Request PATCH] Error fetching existing request:", fetchError)
      return NextResponse.json({ success: false, error: "Request not found" }, { status: 404 })
    }

    // Load acting user's role for permission checks
    let actingRoleName = ""
    if (authUser?.id) {
      const { data: actingProfile } = await supabase
        .from("user_profiles")
        .select("roles(name)")
        .eq("id", authUser.id)
        .single()

      actingRoleName = (actingProfile?.roles as any)?.name || ""
    }

    if (
      actingRoleName === "marketing-head-office" &&
      !existingRequest.is_from_non_staff &&
      !existingRequest.assigned_to
    ) {
      return NextResponse.json(
        { success: false, error: "Assign this request to a marketing staff member before processing it." },
        { status: 403 },
      )
    }

    // Detect HOD approval/rejection for email notification
    const isHODApproval = requestData.request_status === "hod_approved" || requestData.hod_approved === true
    const isHODRejection = requestData.request_status === "hod_rejected" || requestData.hod_approved === false
    const statusChanged = existingRequest.request_status !== requestData.request_status

    // If HOD is approving/rejecting, get HOD details
    let hodDetails: any = null
    if ((isHODApproval || isHODRejection) && authUser?.id) {
      const { data: hodProfile } = await supabase
        .from("user_profiles")
        .select(`
          full_name,
          departments!user_profiles_department_id_fkey(department_name)
        `)
        .eq("id", authUser.id)
        .single()

      hodDetails = hodProfile
    }

    const isStatusChangingToSentToRegionalAccounts =
      requestData.status === "sent_to_regional_accounts" && existingRequest.status !== "sent_to_regional_accounts"

    if (isStatusChangingToSentToRegionalAccounts) {
      console.log("[v0] Status changing to sent_to_regional_accounts - processing regional workflow")

      const requestLocation = existingRequest.locations as any
      const locationName = requestLocation?.name || "Unknown Location"
      const locationType = requestLocation?.type || "regional"

      // Update workflow status to move dashboard card from Pending to In Progress
      currentPayload.workflow_stage = "in_progress"
      currentPayload.sent_to_accounts_date = new Date().toISOString()

      // Create notification for regional accounts team
      if (authUser?.id) {
        const { data: regionalAccountsUsers } = await supabase
          .from("user_profiles")
          .select("id")
          .eq("location_id", existingRequest.location_id)
          .eq("roles.name", "accounts")
          .eq("is_active", true)

        if (regionalAccountsUsers && regionalAccountsUsers.length > 0) {
          const notifications = regionalAccountsUsers.map((user) => ({
            user_id: user.id,
            title: `Pest Request Sent to Regional Accounts`,
            message: `Pest control request #${id} from ${locationName} has been sent to accounts for processing.`,
            type: "regional_accounts_notification",
            reference_id: id,
            reference_type: "pest",
            created_at: new Date().toISOString(),
          }))

          await supabase.from("notifications").insert(notifications)
          console.log("[v0] Created regional accounts notifications for", notifications.length, "users")
        }
      }

      // Log the workflow transition
      console.log("[v0] Pest request workflow updated:", {
        id,
        oldStatus: existingRequest.status,
        newStatus: "sent_to_regional_accounts",
        location: locationName,
        locationType,
        workflowStage: "in_progress",
      })
    }

    // Update the main pest request
    const performUpdate = (payload: Record<string, any>) =>
      supabase.from("pest_requests").update(payload).eq("id", id).select().single()

    let { data, error } = await performUpdate(currentPayload)

    const attemptedColumns = new Set<string>()
    while (error) {
      const missingColumn = detectMissingOptionalColumn(error)
      if (!missingColumn || attemptedColumns.has(missingColumn)) break

      console.warn(`[v0] Optional column "${missingColumn}" missing in pest_requests. Retrying update without it.`)
      attemptedColumns.add(missingColumn)
      delete currentPayload[missingColumn]
      ;({ data, error } = await performUpdate(currentPayload))
    }

    if (error) {
      console.error("[v0] Error updating pest request:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    // Send email notification if HOD approved or rejected
    if ((isHODApproval || isHODRejection) && statusChanged && existingRequest.requested_by_user?.email) {
      try {
        const requesterEmail = existingRequest.requested_by_user.email
        const requesterName = existingRequest.requested_by_user.full_name || "Staff Member"
        const hodName = hodDetails?.full_name || "Head of Department"
        const departmentName = (hodDetails?.departments as any)?.department_name || "Your Department"

        if (isHODApproval) {
          const emailHTML = getHODApprovalEmailHTML({
            staffName: requesterName,
            requestType: "Pest Control",
            requestId: id,
            hodName: hodName,
            department: departmentName,
            approvalDate: new Date().toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            }),
          })

          await sendEmail({
            to: requesterEmail,
            subject: `✅ Your Pest Control Request #${id} Has Been Approved`,
            html: emailHTML,
          })

          console.log(`[Pest Request] Approval email sent to ${requesterEmail}`)
        } else if (isHODRejection) {
          const emailHTML = getHODRejectionEmailHTML({
            staffName: requesterName,
            requestType: "Pest Control",
            requestId: id,
            hodName: hodName,
            department: departmentName,
            rejectionDate: new Date().toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            }),
            reason: requestData.hod_comments || requestData.rejection_reason || "No reason provided",
          })

          await sendEmail({
            to: requesterEmail,
            subject: `❌ Your Pest Control Request #${id} Was Not Approved`,
            html: emailHTML,
          })

          console.log(`[Pest Request] Rejection email sent to ${requesterEmail}`)
        }
      } catch (emailError) {
        console.error("[Pest Request] Error sending email notification:", emailError)
        // Don't fail the request update if email fails
      }
    }

    // Handle services update if provided
    if (services && Array.isArray(services)) {
      const normalizedServices: ServiceInput[] = services.map((service: any) => ({
        service_id: service.service_id ?? service.service_type_id ?? null,
        custom_service_name: service.custom_service_name || null,
        quantity: service.quantity || 1,
        notes: service.notes || null,
      }))

      await replacePestRequestServices(supabase, id, normalizedServices)
    }

    const normalizedData = data
      ? {
          ...data,
          contact_person: data.contact_person || data.client_contact || requestData.contact_person || null,
          custom_client_name: data.custom_client_name || data.client_name || requestData.custom_client_name || null,
        }
      : data

    return NextResponse.json({ success: true, data: normalizedData })
  } catch (error: any) {
    console.error("[v0] Error in pest request update:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()

    // Get authenticated user to check for admin role
    const sessionSupabase = await createClient()
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    // Check if user is admin
    let isAdmin = false
    if (authUser?.id) {
      const { data: userProfile } = await supabase
        .from("user_profiles")
        .select("roles(name)")
        .eq("id", authUser.id)
        .single()
      
      const roleName = ((userProfile?.roles as any)?.name || "").toLowerCase()
      isAdmin = roleName === "admin"
    }

    const { data: existing, error: fetchError } = await supabase
      .from("pest_requests")
      .select("status, hod_approved, assigned_to")
      .eq("id", id)
      .single()

    if (fetchError) {
      console.error("[v0] Error fetching pest request before delete:", fetchError)
      return NextResponse.json({ success: false, error: fetchError.message }, { status: 500 })
    }

    // Admin can bypass all deletion restrictions
    if (!isAdmin) {
      const status = existing?.status?.toLowerCase()
      if (status && ["approved", "completed", "hod-approved"].includes(status)) {
        return NextResponse.json(
          {
            success: false,
            title: "Request Cannot Be Deleted",
            error:
              "This request has been approved or completed and cannot be deleted. Please contact your Head of Department or the Marketing Department if you need assistance.",
            contactInfo: "Email: marketing@qccgh.com",
          },
          { status: 403 },
        )
      }

      // Check if request is assigned to marketing staff (being worked on)
      if (existing?.assigned_to) {
        return NextResponse.json(
          {
            success: false,
            title: "Request Is Being Worked On",
            error:
              "This request has been assigned to our Marketing team and is currently being worked on by management. Deletion and editing are not permitted while work is in progress. If you need to cancel or modify this request, please contact the Marketing Department.",
            contactInfo: "Email: marketing@qccgh.com | Phone: Head Office Reception",
          },
          { status: 403 },
        )
      }

      // Check if HOD has approved this request (management involved)
      if (existing?.hod_approved === true) {
        return NextResponse.json(
          {
            success: false,
            title: "Request Cannot Be Deleted",
            error:
              "Your Head of Department has reviewed and approved this request. Our Management team is now handling the process. If you need to cancel or modify this request, please contact your Head of Department or the Marketing Department.",
            contactInfo: "Contact your HOD or email: marketing@qccgh.com",
          },
          { status: 403 },
        )
      }

      // Check if marketing team has created an estimate (work started)
      const { data: estimate, error: estimateError } = await supabase
        .from("estimates_table")
        .select("id")
        .eq("pest_request_id", id)
        .maybeSingle()

      if (estimateError) {
        console.error("[v0] Error checking estimate before delete:", estimateError)
        return NextResponse.json({ success: false, error: estimateError.message }, { status: 500 })
      }

      if (estimate) {
        return NextResponse.json(
          {
            success: false,
            title: "Request Cannot Be Deleted",
            error:
              "Our Marketing team has begun processing your request and an estimate has been prepared. Deletion is not permitted at this stage. For cancellations or modifications, please contact the Marketing Department or Management.",
            contactInfo: "Email: marketing@qccgh.com | Phone: Head Office Reception",
          },
          { status: 403 },
        )
      }

      // Check if request has been assigned to marketing team (being reviewed)
      const { data: assignments, error: assignmentError } = await supabase
        .from("marketing_team_assignments")
        .select("id")
        .eq("pest_request_id", id)
        .limit(1)

      if (assignmentError) {
        console.error("[v0] Error checking assignments before delete:", assignmentError)
        return NextResponse.json({ success: false, error: assignmentError.message }, { status: 500 })
      }

      if (assignments && assignments.length > 0) {
        return NextResponse.json(
          {
            success: false,
            title: "Request Cannot Be Deleted",
            error:
              "This request has been assigned to our Marketing team and is currently under active review. Deletion is not possible during the review process. If you wish to cancel this request, please contact the Marketing Department.",
            contactInfo: "Email: marketing@qccgh.com",
          },
          { status: 403 },
        )
      }
    }

    // Admin or all checks passed - proceed with deletion
    // If admin is deleting a request with an estimate, also delete related records
    if (isAdmin) {
      // Delete related estimate line items first
      const { data: estimates } = await supabase
        .from("estimates_table")
        .select("id")
        .eq("pest_request_id", id)
      
      if (estimates && estimates.length > 0) {
        for (const est of estimates) {
          await supabase.from("estimate_line_items").delete().eq("estimate_id", est.id)
        }
        await supabase.from("estimates_table").delete().eq("pest_request_id", id)
      }
      
      // Delete marketing assignments
      await supabase.from("marketing_team_assignments").delete().eq("pest_request_id", id)
      
      // Delete pest request services
      await supabase.from("pest_request_services").delete().eq("pest_request_id", id)
      
      console.log(`[v0] Admin ${authUser?.id} deleted pest request ${id} with all related records`)
    }

    const { error } = await supabase.from("pest_requests").delete().eq("id", id)

    if (error) {
      console.error("[v0] Error deleting pest request:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[v0] Error in pest request deletion:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
