import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { createClient } from "@/lib/supabase/server"
import { normalizeRoleName } from "@/lib/roles"
import { updateWorkflowStatus } from "@/lib/workflow-status"

export async function GET(request: NextRequest) {
  try {
    const adminSupabase = getSupabaseAdminClient()
    const userSupabase = await createClient()

    // Get current user for location filtering
    const {
      data: { user },
    } = await userSupabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ 
        success: false, 
        error: "Unauthorized - Please log in again" 
      }, { status: 401 })
    }

    // Get user profile with location and role
    const { data: userProfile, error: profileError } = await adminSupabase
      .from("user_profiles")
      .select(`
        id, 
        location_id, 
        role_id, 
        roles(name), 
        locations!user_profiles_location_id_fkey(name, type)
      `)
      .eq("id", user.id)
      .single()

    if (profileError || !userProfile) {
      console.error("[Estimate API] Profile fetch error:", profileError)
      return NextResponse.json({ 
        success: false,
        error: "Profile not found or incomplete. Please ensure your profile has a role and location assigned." 
      }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const normalizedRoleName = normalizeRoleName(roleName)
    const userLocationId = userProfile.location_id
    const locationType = ((userProfile.locations as any)?.type || "").toLowerCase()
    const normalizedLocationType = locationType.replace(/_/g, "-")
    
    // Determine user access level
    const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office"].includes(normalizedRoleName) && normalizedLocationType.includes("head-office")
    const isRegionalMarketing = normalizedRoleName === "regional-marketing" && !normalizedLocationType.includes("head-office")
    
    // Head office accounts can see all estimates
    const isHeadOfficeAccounts = [
      "accounts", 
      "accounts-head-office", 
      "accounts-staff",
      "admin", 
      "director"
    ].includes(normalizedRoleName) || normalizedLocationType.includes("head-office") || normalizedLocationType.includes("head office")
    const isRegionalAccountsUser = normalizedRoleName === "regional-accounts"

    // Fetch estimates without FK joins (to avoid relationship detection issues)
    const { data: estimates, error: estimatesError } = await adminSupabase
      .from("estimates_table")
      .select(`
        id,
        estimate_number,
        jcr_number,
        client_id,
        location_id,
        chemicals_used,
        subtotal,
        discount_percentage,
        discount_amount,
        commission_percentage,
        commission_amount,
        total_amount,
        status,
        invoice_generated,
        created_at,
        prepared_by,
        pest_request_id,
        ready_for_accounts,
        target_accounts_type,
        ho_marketing_requires_approval,
        ho_marketing_approval_status,
        ho_marketing_approved_by,
        ho_marketing_approved_at
      `)
      .order("created_at", { ascending: false })

    if (estimatesError) {
      console.error("[Estimate API] Error fetching pest control estimates:", estimatesError)
      return NextResponse.json({ 
        success: false,
        error: "Failed to fetch estimates. This may be due to missing database columns. Please run the database migration script.",
        details: estimatesError.message 
      }, { status: 500 })
    }

    // Fetch related pest requests separately
    const requestIds = estimates?.map(e => e.pest_request_id).filter(Boolean) || []
    let pestRequestsMap = new Map()
    
    if (requestIds.length > 0) {
      const { data: pestRequests } = await adminSupabase
        .from("pest_requests")
        .select(`
          id, 
          location_id, 
          service_type, 
          client_id,
          custom_client_name,
          requester_email,
          requested_by, 
          is_from_non_staff,
          services:pest_request_services(
            id,
            service_id,
            custom_service_name,
            quantity,
            pest_services:pest_service_types(id, service_name)
          )
        `)
        .in("id", requestIds)
      
      if (pestRequests) {
        pestRequests.forEach(req => pestRequestsMap.set(req.id, req))
      }
    }

    // Fetch related user profiles separately (for both creators and requesters)
    const creatorIds = estimates?.map(e => e.prepared_by).filter(Boolean) || []
    const requesterIds = Array.from(pestRequestsMap.values())
      .map((r: any) => r.requested_by)
      .filter(Boolean)
    const allUserIds = [...new Set([...creatorIds, ...requesterIds])]
    
    let userProfilesMap = new Map()
    
    if (allUserIds.length > 0) {
      const { data: userProfiles } = await adminSupabase
        .from("user_profiles")
        .select("id, full_name, location_id")
        .in("id", allUserIds)
      
      if (userProfiles) {
        userProfiles.forEach(user => userProfilesMap.set(user.id, user))
      }
    }

    // Fetch locations separately
    const locationIds = [
      ...Array.from(pestRequestsMap.values()).map((r: any) => r.location_id),
      ...Array.from(userProfilesMap.values()).map((u: any) => u.location_id),
    ].filter(Boolean)
    
    let locationsMap = new Map()
    
    if (locationIds.length > 0) {
      const { data: locations } = await adminSupabase
        .from("locations")
        .select("id, name, region, type")
        .in("id", locationIds)
      
      if (locations) {
        locations.forEach(loc => locationsMap.set(loc.id, loc))
      }
    }

    // Fetch client details separately
    const clientIds = [
      ...estimates?.map(e => e.client_id).filter(Boolean) || [],
      ...Array.from(pestRequestsMap.values()).map((r: any) => r.client_id).filter(Boolean)
    ]
    const uniqueClientIds = [...new Set(clientIds)]
    let clientsMap = new Map()
    
    if (uniqueClientIds.length > 0) {
      const { data: clients } = await adminSupabase
        .from("clients")
        .select("id, name, email, phone, contact_person")
        .in("id", uniqueClientIds)
      
      if (clients) {
        clients.forEach(client => clientsMap.set(client.id, client))
      }
    }

    // Apply location filtering based on user role and permissions
    let filteredData = estimates || []
    
    if (isRegionalMarketing && userLocationId) {
      // Regional marketing can see estimates from their location (via estimate.location_id OR pest_request.location_id)
      console.log("[Estimates API] Applying regional filter for location:", userLocationId, "Total estimates before filter:", estimates?.length || 0)
      
      // Debug log each estimate's location info
      estimates?.forEach((est) => {
        const pestRequest = pestRequestsMap.get(est.pest_request_id)
        console.log("[Estimates API] Estimate:", est.id, "location_id:", est.location_id, "pest_request location:", pestRequest?.location_id, "user location:", userLocationId)
      })
      
      filteredData = filteredData.filter((estimate) => {
        // Check estimate's own location_id first
        if (estimate.location_id === userLocationId) {
          console.log("[Estimates API] ✅ Match by estimate.location_id:", estimate.id)
          return true
        }
        // Then check via linked pest request
        const pestRequest = pestRequestsMap.get(estimate.pest_request_id)
        if (pestRequest?.location_id === userLocationId) {
          console.log("[Estimates API] ✅ Match by pest_request.location_id:", estimate.id)
          return true
        }
        console.log("[Estimates API] ❌ No match for estimate:", estimate.id)
        return false
      })
    } else if (!isHeadOfficeAccounts && !isHeadOfficeMarketing && userLocationId) {
      // Other regional users (non-marketing) see their location or estimates they created
      filteredData = filteredData.filter((estimate) => {
        // Check estimate's own location_id first
        if (estimate.location_id === userLocationId) {
          return true
        }
        const pestRequest = pestRequestsMap.get(estimate.pest_request_id)
        const creator = userProfilesMap.get(estimate.prepared_by)
        
        return pestRequest?.location_id === userLocationId || creator?.location_id === userLocationId
      })
    }
    // Head office users (accounts, marketing heads) see all estimates

    if (isRegionalAccountsUser) {
      filteredData = filteredData.filter((estimate) => estimate.target_accounts_type !== "head-office-accounts")
    }

    console.log("[Estimate API] Filtering result:", {
      totalEstimates: estimates?.length || 0,
      afterFilter: filteredData.length,
      userLocationId,
      roleName: normalizedRoleName,
      isRegionalMarketing,
      isHeadOfficeMarketing,
      isHeadOfficeAccounts
    })

    // Enhance data with location information
    const enhancedData = filteredData.map((estimate) => {
      const pestRequest = pestRequestsMap.get(estimate.pest_request_id)
      const creator = userProfilesMap.get(estimate.prepared_by)
      const requester = userProfilesMap.get(pestRequest?.requested_by)
      const location = locationsMap.get(pestRequest?.location_id || creator?.location_id)
      
      // Try to get client from estimate first, then from pest request
      const clientId = estimate.client_id || pestRequest?.client_id
      const client = clientId ? clientsMap.get(clientId) : null

      // Determine client name: 
      // 1. First try client from clients table (either from estimate or pest request)
      // 2. Then try custom_client_name from pest request (for non-staff requests)
      // 3. Then use staff requester name if from staff
      // 4. Fall back to "Unknown Client"
      let displayClientName = "Unknown Client"
      let displayClientEmail = ""
      let displayClientPhone = ""

      if (client) {
        // Client exists in clients table
        displayClientName = client.name
        displayClientEmail = client.email || ""
        displayClientPhone = client.phone || ""
      } else if (pestRequest?.custom_client_name) {
        // Non-staff request with custom client data stored in pest_requests table
        displayClientName = pestRequest.custom_client_name
        displayClientEmail = pestRequest.requester_email || ""
        displayClientPhone = requester?.phone || ""
      } else if (pestRequest && !pestRequest.is_from_non_staff && requester?.full_name) {
        // Staff request - use requester name
        displayClientName = `${requester.full_name} (Staff Request)`
        displayClientEmail = requester.email || ""
        displayClientPhone = requester.phone || ""
      }

      return {
        ...estimate,
        // Client info - ensure client_id is included for invoice generation
        client_id: clientId || null,
        client_name: displayClientName,
        client_email: displayClientEmail,
        client_phone: displayClientPhone,
        // Consistency mappings
        total_cost: estimate.total_amount, // For legacy compatibility
        sent_to_accounts: estimate.invoice_generated,
        discount_percentage: estimate.discount_percentage || 0,
        commission_rate: estimate.commission_percentage || 0,
        created_by: estimate.prepared_by,
        request_id: estimate.pest_request_id,
        // Location info
        location_id: pestRequest?.location_id || creator?.location_id,
        location_name: location?.name || "Unknown",
        location_region: location?.region || "",
        location_type: location?.type || "",
        request_number: pestRequest?.id || "",
        service_type: pestRequest?.service_type || "",
        created_by_name: creator?.full_name || "Unknown",
        ho_marketing_requires_approval: estimate.ho_marketing_requires_approval ?? false,
        ho_marketing_approval_status: estimate.ho_marketing_approval_status || "pending",
        ho_marketing_approved_by: estimate.ho_marketing_approved_by || null,
        ho_marketing_approved_at: estimate.ho_marketing_approved_at || null,
      }
    })

    console.log(
      `[Estimate API] Fetched ${enhancedData.length} pest control estimates for user role: ${roleName}, isHeadOffice: ${isHeadOfficeAccounts}, location: ${userLocationId}`,
    )

    return NextResponse.json({
      success: true,
      data: enhancedData,
      userRole: roleName,
      isHeadOffice: isHeadOfficeAccounts,
      userLocation: userLocationId,
      locationType: locationType,
    })
  } catch (error: any) {
    console.error("[Estimate API] Error fetching pest control estimates:", error)
    return NextResponse.json({ 
      success: false,
      error: error.message || "Failed to fetch estimates",
      hint: "Please ensure the database schema is up to date by running FIX_ESTIMATE_SCHEMA_ERRORS.sql"
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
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

    // Get user profile and location info
    const { data: userProfile, error: userProfileError } = await adminSupabase
      .from("user_profiles")
      .select(`
        id, 
        location_id, 
        role_id,
        roles(name),
        locations!user_profiles_location_id_fkey(name, type)
      `)
      .eq("id", user.id)
      .single()

    if (!userProfile || userProfileError) {
      console.error("[Estimate Creation] User profile error:", userProfileError)
      return NextResponse.json({ 
        error: "User profile not found or incomplete. Please ensure your profile has a role and location assigned." 
      }, { status: 404 })
    }

    const normalizedRole = normalizeRoleName((userProfile.roles as any)?.name || "")
    const locationType = ((userProfile.locations as any)?.type || "").toLowerCase()
    const userLocationId = userProfile.location_id
    const moduleHeadRoles = new Set(["marketing-head", "marketing-head-office"])
    const hoMarketingStaffRoles = new Set(["marketing-staff-ho"])
    const assignmentEnforcedRoles = new Set(["marketing-head", "marketing-head-office", "marketing-staff", "marketing-staff-ho"])
    const isModuleHead = moduleHeadRoles.has(normalizedRole)
    const shouldEnforceAssignment = assignmentEnforcedRoles.has(normalizedRole) || locationType === "head-office"
    const isHeadOfficeMarketingStaff = hoMarketingStaffRoles.has(normalizedRole)
    const isHeadOfficeMarketingUser = (locationType.includes("head") && normalizedRole.includes("marketing")) || isHeadOfficeMarketingStaff
    const requiresHoMarketingApproval = (isHeadOfficeMarketingUser && !isModuleHead) || isHeadOfficeMarketingStaff

    const body = await request.json()
    const {
      pest_request_id,
      jcr_number,
      client_name,
      client_email,
      client_phone,
      discount_percentage = 0,
      commission_rate = 0,
      total_cost,
      chemicals_used = [],
      notes = "",
      sent_to_accounts = false,
      status = "draft",
    } = body

    // Validation
    if (!pest_request_id) {
      return NextResponse.json({ error: "Pest request ID is required" }, { status: 400 })
    }

    // Get full request details including client info
    console.log("[Estimate API] Looking up pest request:", pest_request_id)
    const { data: requestRecord, error: requestLookupError } = await adminSupabase
      .from("pest_requests")
      .select(`
        id, 
        assigned_to, 
        requested_by, 
        location_id, 
        status,
        service_type,
        client_id,
        custom_client_name,
        requester_email,
        is_from_non_staff
      `)
      .eq("id", pest_request_id)
      .single()

    if (requestLookupError || !requestRecord) {
      console.error("[Estimate API] Pest request not found. ID:", pest_request_id)
      console.error("[Estimate API] Error details:", requestLookupError)
      console.error("[Estimate API] Request record:", requestRecord)
      return NextResponse.json({ 
        error: "Pest request not found", 
        details: requestLookupError?.message || "No matching pest request found",
        pest_request_id 
      }, { status: 404 })
    }
    console.log("[Estimate API] Pest request found:", requestRecord.id)

    // Fetch client details from clients table if client_id exists
    let clientRecord = null
    if (requestRecord.client_id) {
      const { data: clientData } = await adminSupabase
        .from("clients")
        .select("name, email, phone")
        .eq("id", requestRecord.client_id)
        .single()
      
      clientRecord = clientData
    }

    // Fetch requester details for staff requests
    let requesterRecord = null
    if (requestRecord.requested_by) {
      const { data: requesterData } = await adminSupabase
        .from("user_profiles")
        .select("full_name, email")
        .eq("id", requestRecord.requested_by)
        .single()
      
      requesterRecord = requesterData
    }

    // Use client info from clients table, or custom fields from pest request, or fall back to body, or requester name for staff requests
    let finalClientName = "Unknown Client"
    let finalClientEmail = ""
    let finalClientPhone = ""

    if (clientRecord) {
      // External client from clients table
      finalClientName = client_name || clientRecord.name
      finalClientEmail = client_email || clientRecord.email || ""
      finalClientPhone = client_phone || clientRecord.phone || ""
    } else if (requestRecord.custom_client_name) {
      // Non-staff request with custom client data in pest_requests table
      finalClientName = client_name || requestRecord.custom_client_name
      finalClientEmail = client_email || requestRecord.requester_email || ""
      finalClientPhone = client_phone || ""
    } else if (requesterRecord && !requestRecord.is_from_non_staff) {
      // Staff request - use requester details
      finalClientName = client_name || requesterRecord.full_name || "Staff Request"
      finalClientEmail = client_email || requesterRecord.email || ""
      finalClientPhone = client_phone || ""
    } else {
      // Fallback to body parameters
      finalClientName = client_name || "Unknown Client"
      finalClientEmail = client_email || ""
      finalClientPhone = client_phone || ""
    }

    // Ensure estimate always links to a concrete client record before creation so Accounts never sees "Unknown Client"
    let resolvedClientId = requestRecord.client_id || null

    if (!resolvedClientId && finalClientName && finalClientName !== "Unknown Client") {
      try {
        let matchedClientId: number | null = null

        // Try matching by email first (most reliable unique identifier)
        const normalizedEmail = finalClientEmail?.trim().toLowerCase()
        if (normalizedEmail) {
          const { data: existingByEmail } = await adminSupabase
            .from("clients")
            .select("id")
            .ilike("email", normalizedEmail)
            .maybeSingle()

          if (existingByEmail?.id) {
            matchedClientId = existingByEmail.id
          }
        }

        // Fallback: try phone number if email did not match
        if (!matchedClientId && finalClientPhone?.trim()) {
          const { data: existingByPhone } = await adminSupabase
            .from("clients")
            .select("id")
            .eq("phone", finalClientPhone.trim())
            .maybeSingle()

          if (existingByPhone?.id) {
            matchedClientId = existingByPhone.id
          }
        }

        if (matchedClientId) {
          resolvedClientId = matchedClientId
          await adminSupabase
            .from("pest_requests")
            .update({ client_id: matchedClientId })
            .eq("id", requestRecord.id)
        } else {
          // Create a lightweight client record using the collected marketing data
          const clientInsertPayload: Record<string, any> = {
            name: finalClientName.trim(),
            email: finalClientEmail?.trim() || null,
            phone: finalClientPhone?.trim() || null,
            contact_person: finalClientName.trim(),
          }

          if (requestRecord.location_id) clientInsertPayload.location_id = requestRecord.location_id
          else if (userProfile.location_id) clientInsertPayload.location_id = userProfile.location_id

          const { data: newClient, error: clientCreateError } = await adminSupabase
            .from("clients")
            .insert(clientInsertPayload)
            .select("id")
            .single()

          if (clientCreateError) {
            console.error("[Estimate API] Failed to auto-create client for estimate:", clientCreateError)
          } else if (newClient?.id) {
            resolvedClientId = newClient.id
            await adminSupabase
              .from("pest_requests")
              .update({ client_id: newClient.id })
              .eq("id", requestRecord.id)
          }
        }
      } catch (clientLinkError) {
        console.warn("[Estimate API] Client resolution warning:", clientLinkError)
      }
    }

    // ✅ CRITICAL: Check if ANY estimate exists for this request (prevent duplicates)
    // Only ONE estimate allowed per pest request to avoid confusion
    const { data: existingEstimates, error: estimateCheckError } = await adminSupabase
      .from("estimates_table")
      .select("id, estimate_number, prepared_by, user_profiles!estimates_table_prepared_by_fkey(full_name)")
      .eq("pest_request_id", pest_request_id)
      .limit(1)

    // Block duplicate estimates - one estimate per request only
    if (existingEstimates && existingEstimates.length > 0) {
      const existingEstimate = existingEstimates[0]
      const preparedByName = (existingEstimate.user_profiles as any)?.full_name || "another staff member"
      const isOwnEstimate = existingEstimate.prepared_by === user.id
      
      return NextResponse.json({ 
        error: isOwnEstimate 
          ? `You have already generated an estimate (#${existingEstimate.estimate_number}) for this pest request. Please edit your existing estimate instead of creating a new one.`
          : `An estimate (#${existingEstimate.estimate_number}) already exists for this request, created by ${preparedByName}. Only one estimate is allowed per request.`,
        existing_estimate_id: existingEstimate.id,
        existing_estimate_number: existingEstimate.estimate_number,
        is_duplicate: true
      }, { status: 409 })
    }

    // Permission check: 
    // 1. Module head (marketing-head, marketing-head-office) can always generate
    // 2. Head office accounts staff can work on ANY JCR estimate (no assignment needed)
    // 3. Head office staff assigned to the request can generate
    // 4. Regional marketing can generate for ANY request in their location (no assignment needed)
    // 5. Others cannot

    const isRegionalMarketing = normalizedRole.includes("regional-marketing") || normalizedRole.includes("marketing-regional")
    const isAccountsStaff = ["accounts", "accounts-head-office", "regional-accounts"].includes(normalizedRole)
    
    // For POST (creation), there's no estimate_id yet, so isJCREstimate is always false
    // Only PATCH (update) would have an estimate_id to check
    const isJCREstimate = false
    
    // Accounts staff can work on ANY estimate without assignment restrictions
    if (!isAccountsStaff) {
      // For non-accounts users, apply assignment restrictions
      // ✅ CRITICAL: Check if user is assigned via marketing_team_assignments
      const { data: assignments } = await adminSupabase
        .from("marketing_team_assignments")
        .select("id")
        .eq("pest_request_id", pest_request_id)
        .eq("assigned_to", user.id)
        .limit(1)

      const isAssigned = assignments && assignments.length > 0

      // ✅ CRITICAL: Check if request is assigned to SOMEONE ELSE
      const { data: anyAssignment } = await adminSupabase
        .from("marketing_team_assignments")
        .select("assigned_to, assignee:user_profiles!marketing_team_assignments_assigned_to_fkey(full_name)")
        .eq("pest_request_id", pest_request_id)
        .limit(1)

      if (anyAssignment && anyAssignment.length > 0 && anyAssignment[0].assigned_to !== user.id && !isModuleHead) {
        const assigneeName = (anyAssignment[0].assignee as any)?.full_name || "another staff member"
        return NextResponse.json({ 
          error: `This request is already assigned to ${assigneeName}. Only the Marketing Head can generate estimates for requests assigned to others.`,
          is_assigned_to_other: true,
          assigned_to: anyAssignment[0].assigned_to
        }, { status: 403 })
      }

      let canGenerate = false
      let reason = ""

      if (isModuleHead) {
        canGenerate = true
        reason = "Module head has override privileges"
      } else if (isAssigned) {
        canGenerate = true
        reason = "User is assigned to this request"
      } else if (isRegionalMarketing && userLocationId === requestRecord.location_id) {
        canGenerate = true
        reason = "Regional marketing staff can work on all requests in their location"
      } else {
        canGenerate = false
        reason = "You are not assigned to this request. Only assigned staff or the Marketing Head can generate estimates."
      }

      if (!canGenerate) {
        return NextResponse.json({ 
          error: reason,
          is_module_head: isModuleHead,
          is_assigned: isAssigned,
          suggestion: isModuleHead 
            ? "You can assign this request to yourself to work on it."
            : "Please contact your marketing head to get assigned to this request."
        }, { status: 403 })
      }
    }

    if (!total_cost || total_cost <= 0) {
      return NextResponse.json({ error: "Valid total_cost is required" }, { status: 400 })
    }

    // Determine location type to apply correct approval thresholds
    const userLocation = userProfile.locations as any
    const isHeadOffice = userLocation?.type === "head-office" || 
                        userLocation?.name?.toLowerCase().includes("head office")
    
    // Check if Regional HOD approval is required based on location type:
    // - Head Office: Discount ≤ 10% AND Commission ≤ 10% (each individual limit)
    // - Regional: Combined Discount + Commission ≤ 10%
    // Module heads don't need approval since they are the head of the module
    const combinedRate = discount_percentage + commission_rate
    let requiresHODApproval = false
    let approvalReason = ""
    
    if (!isModuleHead) {
      if (isHeadOffice) {
        // Head Office: Check individual limits (10% each)
        if (discount_percentage > 10 || commission_rate > 10) {
          requiresHODApproval = true
          approvalReason = `Head Office threshold exceeded: Discount ${discount_percentage}% ${discount_percentage > 10 ? '(max 10%)' : ''}, Commission ${commission_rate}% ${commission_rate > 10 ? '(max 10%)' : ''}`
        }
      } else {
        // Regional: Check combined limit (10% total)
        if (combinedRate > 10) {
          requiresHODApproval = true
          approvalReason = `Regional threshold exceeded: Combined rate ${combinedRate}% (max 10%)`
        }
      }
    }
    
    // Validate JCR addition when approval is required
    if (requiresHODApproval && jcr_number && jcr_number.trim()) {
      return NextResponse.json({ 
        error: `Cannot add JCR to estimates requiring Regional HOD approval. ${approvalReason}. Please save as draft first and await approval.`,
        requires_approval: true,
        discount_percentage,
        commission_rate,
        combined_rate: combinedRate,
        location_type: isHeadOffice ? "head-office" : "regional",
        threshold: isHeadOffice 
          ? "Discount ≤ 10% AND Commission ≤ 10%" 
          : "Combined Discount + Commission ≤ 10%",
        workflow: "Save as Draft → Regional HOD Approval → Add JCR → Send to Accounts"
      }, { status: 403 })
    }
    
    // Determine status based on approval requirement
    let finalStatus = status

    if (requiresHoMarketingApproval) {
      // Force Head Office marketing submissions into the approval queue
      finalStatus = "pending_approval"
    } else if (requiresHODApproval && (status === "sent_to_accounts" || sent_to_accounts)) {
      // If trying to send to accounts but HOD approval required, set to awaiting Regional HOD approval
      finalStatus = "awaiting_regional_hod_estimate_approval"
    } else if (sent_to_accounts && !requiresHODApproval) {
      finalStatus = "sent_to_accounts"
    }

    // Generate estimate number (max 20 chars for varchar(20) field)
    // Format: EST-YYMMDD-XXXXX (e.g., EST-251105-A1B2C = 17 chars)
    const now = new Date()
    const dateStr = now.toISOString().slice(2, 10).replace(/-/g, '') // YYMMDD format
    const randomStr = Math.random().toString(36).substring(2, 7).toUpperCase()
    const estimateNumber = `EST-${dateStr}-${randomStr}`

    // Calculate discount and commission amounts
    const discountAmount = (total_cost * discount_percentage) / 100
    const commissionAmount = (total_cost * commission_rate) / 100

    const sanitizedJcrNumber = requiresHoMarketingApproval ? null : (jcr_number?.trim() || null)
    const hoApprovalStatus = requiresHoMarketingApproval ? "pending" : "approved"

    // Log what we're about to insert for debugging
    console.log("[Estimate API] Creating estimate with:", {
      estimate_number: estimateNumber,
      pest_request_id,
      client_id: resolvedClientId,
      client_info: { name: finalClientName, email: finalClientEmail, phone: finalClientPhone },
      chemicals_count: chemicals_used?.length || 0,
      total_cost
    })

    // Determine target accounts type based on location
    const targetAccountsType = isHeadOffice ? "head-office-accounts" : "regional-accounts"
    
    // Create estimate with client reference
    const { data: estimate, error } = await adminSupabase
      .from("estimates_table")
      .insert({
        estimate_number: estimateNumber,
        jcr_number: sanitizedJcrNumber,
        pest_request_id,
        client_id: resolvedClientId, // Link to clients table (auto-created if missing)
        location_id: userProfile.location_id,
        discount_percentage,
        commission_percentage: commission_rate,
        total_amount: total_cost,
        subtotal: total_cost,
        discount_amount: discountAmount,
        commission_amount: commissionAmount,
        chemicals_used: chemicals_used, // Store line items as JSONB
        job_descriptions: body.job_descriptions || [], // Store job types as JSONB array
        invoice_generated: finalStatus === "sent_to_accounts",
        status: finalStatus,
        prepared_by: user.id,
        target_accounts_type: targetAccountsType, // Route to correct accounts department
        ho_marketing_requires_approval: requiresHoMarketingApproval,
        ho_marketing_approval_status: hoApprovalStatus,
        ho_marketing_approved_by: requiresHoMarketingApproval ? null : user.id,
        ho_marketing_approved_at: requiresHoMarketingApproval ? null : new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("[Estimate API] Error creating estimate:", error)
      return NextResponse.json({ 
        error: error.message || "Failed to create estimate",
        details: error 
      }, { status: 500 })
    }

    // If Regional HOD approval is required, create notification for Regional HOD
    if (requiresHODApproval && finalStatus === "awaiting_regional_hod_estimate_approval") {
      try {
        // Find the Regional HOD for this location
        const { data: approvers } = await adminSupabase
          .from("user_profiles")
          .select("id, full_name, email, roles!inner(name)")
          .eq("roles.name", "hod")
          .eq("location_id", userProfile.location_id)
        
        if (approvers && approvers.length > 0) {
          // Create notifications for all matching Regional HODs
          const notifications = approvers.map(approver => ({
            user_id: approver.id,
            title: "Regional HOD Estimate Approval Required",
            message: `Estimate ${estimateNumber} requires your approval. ${approvalReason}. Please review and approve.`,
            type: "regional_hod_estimate_approval",
            reference_id: estimate.id,
            reference_type: "estimate",
            created_by: user.id
          }))

          await adminSupabase
            .from("notifications")
            .insert(notifications)
        }
      } catch (notificationError) {
        console.warn("[Estimate API] Failed to send Regional HOD approval notifications:", notificationError)
        // Don't fail the estimate creation if notifications fail
      }
    }

    console.log("[Estimate API] Created estimate:", estimate.estimate_number, "Status:", finalStatus)

    // Update workflow status + pest request status and flags
    try {
      const { data: userProfileForName } = await adminSupabase
        .from("user_profiles")
        .select("full_name")
        .eq("id", user.id)
        .single()

      const workflowStage = requiresHODApproval ? "estimate_pending" : "estimate_draft"
      const newRequestStatus = requiresHODApproval ? "estimate_pending" : "estimate_generated"
      const workflowNote = requiresHODApproval
        ? `Estimate created (${estimateNumber}) awaiting approval (${approvalReason})`
        : `Estimate created (${estimateNumber}) ready for review`

      // Update pest request record with new status/state
      await adminSupabase
        .from("pest_requests")
        .update({
          current_workflow_stage: workflowStage,
          status: newRequestStatus,
          has_estimate: true,
          estimate_id: estimate.id,
          workflow_updated_at: new Date().toISOString()
        })
        .eq("id", pest_request_id)

      await updateWorkflowStatus(
        pest_request_id,
        workflowStage,
        user.id,
        userProfileForName?.full_name || "Marketing Staff",
        workflowNote
      )
    } catch (workflowError) {
      console.warn("[Estimate API] Workflow update failed (non-blocking):", workflowError)
    }

    let successMessage = "Estimate created successfully"

    if (requiresHODApproval && finalStatus === "awaiting_regional_hod_estimate_approval") {
      successMessage = `Estimate created successfully. ${approvalReason} - sent to Regional HOD for approval.`
    }

    if (requiresHoMarketingApproval) {
      successMessage = `${successMessage} Head Office Marketing Head approval is required before a JCR number can be added.`
    }

    return NextResponse.json({
      success: true,
      data: {
        ...estimate,
        requires_approval: requiresHODApproval || requiresHoMarketingApproval,
        ho_marketing_requires_approval: requiresHoMarketingApproval,
        ho_marketing_approval_status: hoApprovalStatus,
        // Include client and request details in response
        client_name: finalClientName,
        client_email: finalClientEmail,
        client_phone: finalClientPhone,
        request_number: requestRecord.id,
        service_type: requestRecord.service_type,
        requested_by_name: requesterRecord?.full_name || "Unknown",
        requested_by_email: requesterRecord?.email || "",
        is_from_non_staff: requestRecord.is_from_non_staff,
      },
      message: successMessage,
    })
  } catch (error: any) {
    console.error("[Estimate API] Error in POST pest-control-estimates:", error)
    return NextResponse.json({ 
      error: error.message || "Failed to create estimate",
      details: error 
    }, { status: 500 })
  }
}
