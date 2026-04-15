import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { createClient } from "@/lib/supabase/server"
import { normalizeRoleName } from "@/lib/roles"
import { sendEmail, getHOMarketingApprovalEmailHTML } from "@/lib/email-service"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const adminSupabase = getSupabaseAdminClient()
    const userSupabase = await createClient()

    // Get current user
    const {
      data: { user },
    } = await userSupabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Fetch estimate with basic fields
    const { data: estimate, error } = await adminSupabase
      .from("estimates_table")
      .select(`
        *
      `)
      .eq("id", id)
      .single()

    if (error) {
      console.error("[Estimate API] Error fetching estimate:", error)
      throw error
    }

    if (!estimate) {
      return NextResponse.json({ error: "Estimate not found" }, { status: 404 })
    }

    // Fetch client data if client_id exists
    let clientData = null
    if (estimate.client_id) {
      const { data: client } = await adminSupabase
        .from("clients")
        .select("id, name, email, phone")
        .eq("id", estimate.client_id)
        .single()
      
      clientData = client
    }

    // Fetch pest request data
    let pestRequestData = null
    if (estimate.pest_request_id) {
      const { data: request, error: pestReqError } = await adminSupabase
        .from("pest_requests")
        .select(`
          id,
          client_id,
          custom_client_name,
          requester_email,
          contact_person,
          requested_by,
          is_from_non_staff,
          location_id
        `)
        .eq("id", estimate.pest_request_id)
        .single()
      
      if (pestReqError) {
        console.log('[Estimate API] Error fetching pest request:', pestReqError)
      }
      
      pestRequestData = request
      
      // If estimate doesn't have client_id but pest request does, link them
      if (!estimate.client_id && request?.client_id) {
        await adminSupabase
          .from("estimates_table")
          .update({ client_id: request.client_id })
          .eq("id", id)
        
        estimate.client_id = request.client_id
        
        // Fetch the client data
        const { data: client } = await adminSupabase
          .from("clients")
          .select("id, name, email, phone")
          .eq("id", request.client_id)
          .single()
        
        clientData = client
      }
    }

    // Fetch requester data for staff requests
    let requesterData = null
    if (pestRequestData?.requested_by) {
      const { data: requester } = await adminSupabase
        .from("user_profiles")
        .select("id, full_name, email")
        .eq("id", pestRequestData.requested_by)
        .single()
      
      requesterData = requester
    }

    // Fetch location data
    let locationData = null
    const locationId = estimate.location_id || pestRequestData?.location_id
    if (locationId) {
      const { data: location } = await adminSupabase
        .from("locations")
        .select("id, name, type, region")
        .eq("id", locationId)
        .single()
      
      locationData = location
    }

    // Determine display names
    let displayClientName = "Unknown Client"
    let displayClientEmail = ""
    let displayClientPhone = ""

    console.log('[Estimate API] Client resolution debug:', {
      hasClientData: !!clientData,
      clientId: estimate.client_id,
      hasPestRequestData: !!pestRequestData,
      pestRequestId: estimate.pest_request_id,
      hasCustomClientName: !!pestRequestData?.custom_client_name,
      hasRequesterData: !!requesterData,
      isFromNonStaff: pestRequestData?.is_from_non_staff
    })

    if (clientData) {
      // Client from clients table
      displayClientName = clientData.name
      displayClientEmail = clientData.email || ""
      displayClientPhone = clientData.phone || ""
      console.log('[Estimate API] Using client from clients table:', displayClientName)
    } else if (pestRequestData?.custom_client_name) {
      // Custom client data from pest request (non-staff requests)
      displayClientName = pestRequestData.custom_client_name
      displayClientEmail = pestRequestData.requester_email || ""
      displayClientPhone = "" // No phone field in pest_requests
      console.log('[Estimate API] Using custom client from pest request:', displayClientName)
    } else if (requesterData && !pestRequestData?.is_from_non_staff) {
      // Staff request - use requester name
      displayClientName = `${requesterData.full_name} (Staff Request)`
      displayClientEmail = requesterData.email || ""
      console.log('[Estimate API] Using requester name (staff request):', displayClientName)
    } else if (estimate.client_name || estimate.business_name) {
      // Fallback: Check if estimate table has client name stored directly
      displayClientName = estimate.client_name || estimate.business_name
      displayClientEmail = estimate.client_email || ""
      displayClientPhone = estimate.client_phone || ""
      console.log('[Estimate API] Using client name from estimate table:', displayClientName)
    } else {
      console.log('[Estimate API] ⚠️ No client data found anywhere, defaulting to "Unknown Client"')
      console.log('[Estimate API] Estimate data:', {
        id: estimate.id,
        client_id: estimate.client_id,
        pest_request_id: estimate.pest_request_id,
        availableFields: Object.keys(estimate)
      })
    }

    return NextResponse.json({
      success: true,
      data: {
        ...estimate,
        client_id: estimate.client_id || pestRequestData?.client_id || null,
        client_name: displayClientName,
        client_email: displayClientEmail,
        client_phone: displayClientPhone,
        request_number: pestRequestData?.id || "",
        location_name: locationData?.name || "",
        location_type: locationData?.type || "",
      }
    })
  } catch (error) {
    console.error("[Estimate API] Error in GET single estimate:", error)
    return NextResponse.json({ error: "Failed to fetch estimate" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const adminSupabase = getSupabaseAdminClient()
    const userSupabase = await createClient()

    // Get current user
    const {
      data: { user },
    } = await userSupabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()

    const {
      jcr_number,
      discount_percentage = 0,
      commission_percentage = 0,
      commission_rate = 0,
      total_amount,
      total_cost,
      subtotal,
      discount_amount,
      commission_amount,
      chemicals_used,
      sent_to_accounts,
      status,
      client_name,
      client_email,
      client_phone,
      location_name,
      service_type,
      request_number,
      ho_marketing_approval_status: requestedHoApprovalStatus,
      ho_marketing_approval_notes: requestedHoApprovalNotes,
    } = body

    const { data: userProfile } = await adminSupabase
      .from("user_profiles")
      .select(`
        id,
        roles!inner(name),
        locations!inner(type)
      `)
      .eq("id", user.id)
      .single()

    const normalizedRole = normalizeRoleName((userProfile?.roles as any)?.name || "")
    const locationType = ((userProfile?.locations as any)?.type || "").toLowerCase()
    const moduleHeadRoles = new Set(["marketing-head", "marketing-head-office"])
    const assignmentEnforcedRoles = new Set(["marketing-head", "marketing-head-office", "marketing-staff"])
    const isModuleHead = moduleHeadRoles.has(normalizedRole)
    const shouldEnforceAssignment = assignmentEnforcedRoles.has(normalizedRole) || locationType === "head-office"
    const hoApprovalStatuses = new Set(["pending", "approved", "rejected", "not_required"])

    // Get current estimate to check approval status
    console.log("[Estimate PATCH] Looking for estimate ID:", id)
    
    let currentEstimate: any = null

    const { data: estimateById, error: fetchError } = await adminSupabase
      .from("estimates_table")
      .select(`
        id,
        status,
        discount_percentage,
        commission_percentage,
        jcr_number,
        pest_request_id,
        client_id,
        location_id,
        ho_marketing_requires_approval,
        ho_marketing_approval_status,
        ho_marketing_approved_by,
        ho_marketing_approved_at,
        ho_marketing_approval_notes,
        prepared_by
      `)
      .eq("id", id)
      .maybeSingle()

    if (fetchError) {
      console.error("[Estimate PATCH] Database error:", fetchError)
      return NextResponse.json({ 
        error: `Database error: ${fetchError.message}. Estimate ID: ${id}` 
      }, { status: 500 })
    }

    currentEstimate = estimateById

    // Fallback: Some legacy links pass estimate_number instead of UUID id
    if (!currentEstimate) {
      const { data: estimateByNumber, error: fallbackError } = await adminSupabase
        .from("estimates_table")
        .select(`
          id,
          status,
          discount_percentage,
          commission_percentage,
          jcr_number,
          pest_request_id,
          client_id,
          location_id,
          ho_marketing_requires_approval,
          ho_marketing_approval_status,
          ho_marketing_approved_by,
          ho_marketing_approved_at,
          ho_marketing_approval_notes,
          prepared_by
        `)
        .eq("estimate_number", id)
        .maybeSingle()

      if (fallbackError) {
        console.warn("[Estimate PATCH] Fallback lookup by estimate_number failed:", fallbackError)
      }

      if (estimateByNumber) {
        console.log("[Estimate PATCH] Matched legacy estimate_number parameter", id, "→", estimateByNumber.id)
        currentEstimate = estimateByNumber
      }
    }

    if (!currentEstimate) {
      console.error("[Estimate PATCH] No estimate found with ID:", id)
      return NextResponse.json({ 
        error: `Estimate not found with ID: ${id}. Please verify the estimate exists in the database.` 
      }, { status: 404 })
    }

    console.log("[Estimate PATCH] Found estimate:", {
      id: currentEstimate.id,
      jcr_number: currentEstimate.jcr_number,
      prepared_by: currentEstimate.prepared_by,
      current_user: user.id
    })
    
    // Handle client information updates
    let finalClientId = currentEstimate.client_id
    
    if (client_name || client_email || client_phone) {
      if (currentEstimate.client_id) {
        // Update existing client
        const clientUpdateData: any = {}
        if (client_name) clientUpdateData.name = client_name
        if (client_email) clientUpdateData.email = client_email
        if (client_phone) clientUpdateData.phone = client_phone
        
        if (Object.keys(clientUpdateData).length > 0) {
          const { error: clientUpdateError } = await adminSupabase
            .from("clients")
            .update(clientUpdateData)
            .eq("id", currentEstimate.client_id)
          
          if (clientUpdateError) {
            console.error("[Estimate API] Error updating client:", clientUpdateError)
          }
        }
      } else if (client_name && client_email) {
        // Create new client if estimate doesn't have one yet (this fixes "Unknown Client" issue)
        const { data: newClient, error: clientCreateError } = await adminSupabase
          .from("clients")
          .insert({
            name: client_name,
            email: client_email,
            phone: client_phone || "",
            location_id: currentEstimate.location_id,
            created_by: user.id,
          })
          .select()
          .single()
        
        if (clientCreateError) {
          console.error("[Estimate API] Error creating client:", clientCreateError)
        } else if (newClient) {
          finalClientId = newClient.id
          console.log("[Estimate API] Created new client:", newClient.id, "for estimate:", id)
        }
      }
    }

    if (shouldEnforceAssignment && currentEstimate.pest_request_id) {
      const { data: requestRecord, error: requestError } = await adminSupabase
        .from("pest_requests")
        .select("id, assigned_to")
        .eq("id", currentEstimate.pest_request_id)
        .single()

      if (requestError || !requestRecord) {
        console.error("[v0] Unable to verify pest request assignment for estimate update:", requestError)
        return NextResponse.json({ error: "Pest request not found" }, { status: 404 })
      }

      if (requestRecord.assigned_to !== user.id) {
        const message = isModuleHead
          ? "Assign this request to yourself before editing the estimate."
          : "You are not assigned to this request and therefore cannot modify its estimate."
        return NextResponse.json({ error: message }, { status: 403 })
      }
    }

    const hoApprovalRequired = Boolean(currentEstimate.ho_marketing_requires_approval)
    const currentHoApprovalStatus = currentEstimate.ho_marketing_approval_status || "pending"
    const normalizedHoStatus = typeof requestedHoApprovalStatus === "string"
      ? requestedHoApprovalStatus.trim().toLowerCase()
      : undefined

    if (normalizedHoStatus && !hoApprovalStatuses.has(normalizedHoStatus)) {
      return NextResponse.json({
        error: "Invalid Head Office marketing approval status provided.",
      }, { status: 400 })
    }

    if ((normalizedHoStatus || requestedHoApprovalNotes !== undefined) && !isModuleHead) {
      return NextResponse.json({
        error: "Only Head Office marketing module heads can update approval status or notes.",
      }, { status: 403 })
    }

    // Check if approval is required based on new or existing discount/commission rates
    const newDiscountPercentage = discount_percentage !== undefined ? discount_percentage : currentEstimate.discount_percentage || 0
    const newCommissionPercentage = commission_percentage !== undefined 
      ? commission_percentage 
      : (commission_rate !== undefined ? commission_rate : currentEstimate.commission_percentage || 0)
    const requiresApproval = !isModuleHead && (newDiscountPercentage > 5 || newCommissionPercentage > 5)

    // Validate JCR addition when approval is required
    if (requiresApproval && jcr_number && jcr_number.trim() && jcr_number !== currentEstimate.jcr_number) {
      // Check if estimate has been approved
      if (!currentEstimate.approval_status || currentEstimate.approval_status !== 'approved') {
        return NextResponse.json({ 
          error: "Cannot add or modify JCR on estimates requiring approval until they are approved by Marketing Head or Regional HOD",
          requires_approval: true,
          current_status: currentEstimate.approval_status || 'pending',
          discount_percentage: newDiscountPercentage,
          commission_percentage: newCommissionPercentage
        }, { status: 403 })
      }
    }

    const sanitizedJcrNumber = typeof jcr_number === "string" ? jcr_number.trim() : jcr_number
    const jcrHasChanged =
      jcr_number !== undefined && sanitizedJcrNumber !== (currentEstimate.jcr_number || null)
    const hoApprovalSatisfied =
      !hoApprovalRequired ||
      currentHoApprovalStatus === "approved" ||
      (normalizedHoStatus === "approved" && isModuleHead)

    // Validate client name exists before allowing JCR addition
    if (jcrHasChanged && sanitizedJcrNumber) {
      // Get client info to validate name
      let clientNameExists = false
      
      if (finalClientId) {
        const { data: clientData } = await adminSupabase
          .from("clients")
          .select("name")
          .eq("id", finalClientId)
          .single()
        
        clientNameExists = Boolean(clientData?.name?.trim())
      }
      
      // Also check if client_name is provided in the body
      if (!clientNameExists && (!client_name || !client_name.trim())) {
        return NextResponse.json({
          error: "Client name is required before adding JCR number. Please add client details first.",
          requires_client: true,
          jcr_number: sanitizedJcrNumber
        }, { status: 400 })
      }
    }

    if (hoApprovalRequired && jcrHasChanged && !hoApprovalSatisfied) {
      return NextResponse.json({
        error: "Head Office marketing approval is required before a JCR number can be added or modified.",
        ho_marketing_requires_approval: true,
        ho_marketing_approval_status: currentHoApprovalStatus,
      }, { status: 403 })
    }

    // Validate client name exists before sending to accounts
    if (sent_to_accounts || status === "sent_to_accounts") {
      // Get client info
      let clientNameExists = false
      let clientNameValue = ""
      
      if (finalClientId) {
        const { data: clientData } = await adminSupabase
          .from("clients")
          .select("name")
          .eq("id", finalClientId)
          .single()
        
        clientNameExists = Boolean(clientData?.name?.trim())
        clientNameValue = clientData?.name || ""
      }
      
      // Check if client_name is provided in the body
      if (!clientNameExists && (!client_name || !client_name.trim())) {
        return NextResponse.json({
          error: "Client name is required before sending estimate to accounts. Please add client details first.",
          requires_client: true,
          jcr_number: currentEstimate.jcr_number
        }, { status: 400 })
      }
      
      // Also validate JCR number exists
      const jcrToCheck = sanitizedJcrNumber || currentEstimate.jcr_number
      if (!jcrToCheck || !jcrToCheck.trim()) {
        return NextResponse.json({
          error: "JCR number is required before sending estimate to accounts.",
          requires_jcr: true
        }, { status: 400 })
      }
    }

    // Prevent duplicate sending to accounts
    if (sent_to_accounts && currentEstimate.status === "sent_to_accounts") {
      return NextResponse.json({
        error: `This JCR estimate (JCR: ${currentEstimate.jcr_number || 'N/A'}, Estimate: ${id}) has already been sent to the accounts department. It cannot be sent again.`,
        already_sent: true,
        jcr_number: currentEstimate.jcr_number,
        estimate_id: id
      }, { status: 400 })
    }

    // Update estimate with all provided fields
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    // Add fields only if provided
    if (jcr_number !== undefined) updateData.jcr_number = sanitizedJcrNumber || null
    if (discount_percentage !== undefined) updateData.discount_percentage = discount_percentage
    if (commission_percentage !== undefined) updateData.commission_percentage = commission_percentage
    if (commission_rate !== undefined) updateData.commission_percentage = commission_rate
    if (total_amount !== undefined) updateData.total_amount = total_amount
    if (total_cost !== undefined) updateData.total_amount = total_cost
    if (subtotal !== undefined) updateData.subtotal = subtotal
    if (discount_amount !== undefined) updateData.discount_amount = discount_amount
    if (commission_amount !== undefined) updateData.commission_amount = commission_amount
    if (chemicals_used !== undefined) updateData.chemicals_used = chemicals_used
    if (sent_to_accounts !== undefined) updateData.invoice_generated = sent_to_accounts
    if (status !== undefined) updateData.status = status
    
    if (normalizedHoStatus) {
      updateData.ho_marketing_approval_status = normalizedHoStatus

      if (normalizedHoStatus === "approved") {
        updateData.ho_marketing_approved_by = user.id
        updateData.ho_marketing_approved_at = new Date().toISOString()
      } else {
        updateData.ho_marketing_approved_by = null
        updateData.ho_marketing_approved_at = null
      }

      if (normalizedHoStatus === "not_required") {
        updateData.ho_marketing_requires_approval = false
      }
    }

    if (requestedHoApprovalNotes !== undefined) {
      updateData.ho_marketing_approval_notes = requestedHoApprovalNotes
    }

    // Update client_id if a new client was created
    if (finalClientId && finalClientId !== currentEstimate.client_id) {
      updateData.client_id = finalClientId
    }

    const { data: estimate, error } = await adminSupabase
      .from("estimates_table")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("[v0] Error updating estimate:", error)
      throw error
    }

    console.log("[v0] Updated estimate:", estimate.estimate_number)

    // Send email notification if HO Marketing Head approved the estimate
    if (normalizedHoStatus === "approved") {
      try {
        // Get assignment info to find who to email
        const { data: assignment } = await adminSupabase
          .from("marketing_team_assignments")
          .select("assigned_to, user_profiles!marketing_team_assignments_assigned_to_fkey(full_name, email)")
          .eq("pest_request_id", estimate.pest_request_id)
          .single()

        // Get approver info
        const { data: approver } = await adminSupabase
          .from("user_profiles")
          .select("full_name")
          .eq("id", user.id)
          .single()

        // Get client info if exists
        let clientName = "N/A"
        if (estimate.client_id) {
          const { data: client } = await adminSupabase
            .from("clients")
            .select("name")
            .eq("id", estimate.client_id)
            .single()
          if (client) clientName = client.name
        }

        const assignedProfile: any = Array.isArray((assignment as any)?.user_profiles)
          ? (assignment as any).user_profiles[0]
          : (assignment as any)?.user_profiles

        if (assignedProfile?.email) {
          const assignedStaffEmail = assignedProfile.email
          const assignedStaffName = assignedProfile.full_name || "Team Member"
          const approverName = approver?.full_name || "Marketing Head"

          await sendEmail({
            to: assignedStaffEmail,
            subject: `✅ Estimate ${estimate.estimate_number} Approved - Ready for JCR`,
            html: getHOMarketingApprovalEmailHTML({
              staffName: assignedStaffName,
              estimateNumber: estimate.estimate_number,
              requestId: estimate.pest_request_id || "N/A",
              approvedBy: approverName,
              approvalDate: new Date(updateData.ho_marketing_approved_at!).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }),
              clientName: clientName,
              totalAmount: estimate.total_amount?.toFixed(2),
            }),
          })

          console.log(`[v0] Approval email sent to ${assignedStaffEmail}`)
        }
      } catch (emailError) {
        console.error("[v0] Error sending approval email:", emailError)
        // Don't fail the request if email fails
      }
    }

    return NextResponse.json({
      success: true,
      data: estimate,
      message: "Estimate updated successfully",
    })
  } catch (error) {
    console.error("[v0] Error in PATCH estimate:", error)
    return NextResponse.json({ error: "Failed to update estimate" }, { status: 500 })
  }
}
