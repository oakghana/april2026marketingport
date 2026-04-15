import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"
import { initializeApprovalWorkflow } from "@/lib/workflow"
import { sendRequestSubmittedEmail } from "@/lib/workflow-notifications"
import { fetchPestRequestServices, insertPestRequestServices, type ServiceInput } from "@/lib/pest-request-services"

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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId") // Frontend-provided (for reference only)
    const userRole = searchParams.get("userRole") // Frontend-provided (for reference only)
    const assignedOnly = searchParams.get("assignedOnly") === "true"

    console.log("[v0] API called with params - userId:", userId, "role:", userRole, "assignedOnly:", assignedOnly)

    // Use session client to get authenticated user
    const sessionSupabase = await createClient()
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      console.error("[v0] No authenticated user found!")
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    console.log("[v0] Authenticated user ID:", authUser.id)

    // Use admin client for queries (bypasses RLS after we've verified the user)
    const supabase = getSupabaseAdminClient()

    let userLocationId: string | null = null
    let isRegionalMarketing = false
    let userLocationType: string | null = null
    let actualUserId = authUser.id // Use ACTUAL auth user, not query param
    let actualRoleName = ""

    if (authUser) {
      const { data: userProfile } = await supabase
        .from("user_profiles")
        .select("id, location_id, role_id, roles!user_profiles_role_id_fkey!inner(name), locations!user_profiles_location_id_fkey!inner(type)")
        .eq("id", authUser.id)
        .single()

      if (userProfile) {
        userLocationId = userProfile.location_id
        const roleName = (userProfile.roles as any)?.name || ""
        actualRoleName = roleName
        userLocationType = (userProfile.locations as any)?.type || ""
        
        // Head office marketing roles see all locations
        const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office", "marketing-staff"].includes(roleName)
        const isHeadOffice = userLocationType === "head-office" || isHeadOfficeMarketing || ["admin", "director", "hod"].includes(roleName)
        
        // Regional marketing can ONLY see their specific location's requests and work on them independently
        // NO HEAD OFFICE APPROVAL REQUIRED for regional requests
        const isRegionalRole = roleName.includes("regional") && roleName.includes("marketing")
        isRegionalMarketing = isRegionalRole && userLocationType !== "head-office"
        
        console.log("[v0] 🔐 User access control DEBUG:", {
          userId: authUser.id,
          roleName,
          userLocationId,
          userLocationType,
          isRegionalRole,
          isHeadOffice,
          isHeadOfficeMarketing,
          isRegionalMarketing,
          accessScope: isHeadOffice ? "ALL_LOCATIONS" : isRegionalMarketing ? "REGIONAL_AUTONOMOUS" : "ASSIGNED_ONLY"
        })
      }
    }

    // Fetch basic pest requests without FK joins that may not exist yet
    let query = supabase
      .from("pest_requests")
      .select(`*`)
      .order("created_at", { ascending: false })

    // For marketing roles: Show ALL requests (even without HOD approval) to give them time to prepare
    // Marketing staff should see all requests at their location regardless of approval status
    // This allows them to work ahead and be ready when approvals come through
    
    // 🔒 CRITICAL SECURITY: Regional staff MUST ONLY see their specific location's requests
    // Enforcement rules:
    // 1. Regional staff CANNOT see head office requests
    // 2. Regional staff CANNOT see other regional locations
    // 3. Regional staff CANNOT see cross-location data
    // 4. Only head office roles have multi-location visibility
    
    // Determine if user is a regional manager
    // Check for both "hod" role at regional location OR "regional-manager" role
    const isRegionalManager = (actualRoleName === "hod" || actualRoleName === "regional-manager") && userLocationType !== "head-office"
    
    // Check if user is head office marketing (should see Head Office + Greater Accra)
    const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office", "marketing-staff"].includes(actualRoleName) && userLocationType === "head-office"
    
    // Apply location filter for regional marketing (strict single location access)
    if (isRegionalMarketing && userLocationId) {
      console.log("[v0] 🔒 REGIONAL MARKETING: Applying autonomous regional filter")
      console.log("[v0] Regional marketing role:", actualRoleName, "| Location ID:", userLocationId)
      
      // STRICT ENFORCEMENT: ONLY show requests where location_id EXACTLY matches user's location
      // Regional marketing has full autonomy - no head office approval needed for regional requests
      query = query
        .eq("location_id", userLocationId)
        .not("location_id", "is", null)
      
      console.log("[v0] ✅ Regional marketing filter: AUTONOMOUS access to location_id =", userLocationId)
    } else if (isHeadOfficeMarketing && userLocationId) {
      // Head Office Marketing gets VIEW-ONLY access to all locations but cannot work on regional requests
      console.log("[v0] 🏢 HEAD OFFICE MARKETING: View-only access to all locations")
      // No location filter - they can view all but assignment/work permissions are handled elsewhere
    } else if (isRegionalManager && userLocationId) {
      console.log("[v0] 🔒 REGIONAL MANAGER: Applying single-location filter")
      query = query
        .eq("location_id", userLocationId)
        .not("location_id", "is", null)
    }

    // If user is staff, non-staff, client, or accounts - only show their own requests
    // NOTE: Regional managers (HOD at regional locations) should see ALL location requests, not just their own
    if (["staff", "non-staff", "client", "accounts"].includes(actualRoleName) && actualUserId) {
      console.log("[v0] Restricting to user's own requests for role:", actualRoleName)
      query = query.eq("requested_by", actualUserId)
    }
    
    // Special case: Head office HOD sees all locations
    if (actualRoleName === "hod" && userLocationType === "head-office") {
      console.log("[v0] Head office HOD - sees all locations")
    }

    // If assignedOnly is true, filter to show only requests assigned to this user
    if (assignedOnly && actualUserId) {
      console.log("[v0] Showing only assigned requests for user:", actualUserId)
      query = query.eq("assigned_to", actualUserId)
    }

    const { data: requests, error } = await query

    if (error) {
      console.error("[v0] Error fetching pest requests:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    // 🔍 DEBUG: Log what we got for regional users
    if (isRegionalMarketing || isRegionalManager) {
      console.log("[v0] 🔍 REGIONAL RESULTS:")
      console.log("[v0] - User role:", actualRoleName)
      console.log("[v0] - User location_id:", userLocationId)
      console.log("[v0] - Requests returned:", requests?.length || 0)
      console.log("[v0] - Request location IDs:", requests?.map(r => ({id: r.id, location_id: r.location_id})) || [])
    }

    console.log("[v0] Successfully fetched", requests?.length || 0, "pest requests")

    // Enrich with related data
    const enrichedRequests = await Promise.all(
      (requests || []).map(async (request) => {
        // Fetch client if client_id exists
        let client = null
        if (request.client_id) {
          const { data: clientData } = await supabase
            .from("clients")
            .select("name, email, phone, address")
            .eq("id", request.client_id)
            .single()
          client = clientData
        }

        // Fetch location if location_id exists
        let location = null
        if (request.location_id) {
          const { data: locationData } = await supabase
            .from("locations")
            .select("name, region, type")
            .eq("id", request.location_id)
            .single()
          location = locationData
        }

        // Fetch requested_by user
        let requested_by_user = null
        if (request.requested_by) {
          const { data: userData } = await supabase
            .from("user_profiles")
            .select(`
              full_name,
              email,
              phone,
              rank,
              departments!user_profiles_department_id_fkey(name)
            `)
            .eq("id", request.requested_by)
            .single()
          requested_by_user = userData
        }

        // Fetch assigned_to user
        let assigned_to_user = null
        if (request.assigned_to) {
          const { data: userData } = await supabase
            .from("user_profiles")
            .select("full_name, email")
            .eq("id", request.assigned_to)
            .single()
          assigned_to_user = userData
        }

        return {
          ...request,
          description: request.service_description,
          client,
          location,
          requested_by_user,
          assigned_to_user,
        }
      })
    )

    console.log("[v0] Successfully fetched", enrichedRequests?.length || 0, "pest requests")

    const requestsWithEstimates = await Promise.all(
      (enrichedRequests || []).map(async (request) => {
        const { data: estimates } = await supabase
          .from("estimates_table")
          .select("id, estimate_number, status, total_amount, created_by, created_at, jcr_number, ready_for_accounts, user_profiles!estimates_table_created_by_fkey(full_name, email)")
          .eq("pest_request_id", request.id)

        // Fetch services for this request
        const services = await fetchPestRequestServices(supabase, request.id)
        console.log(`[v0] Fetched ${services.length} services for request ${request.id}`)

        const hasEstimate = estimates && estimates.length > 0
        const firstEstimate = hasEstimate ? estimates[0] : null

        const estimateCreatorProfile: any = Array.isArray((firstEstimate as any)?.user_profiles)
          ? (firstEstimate as any).user_profiles[0]
          : (firstEstimate as any)?.user_profiles

        return {
          ...request,
          estimates: estimates || [],
          has_estimate: hasEstimate,
          estimate_created_by: estimateCreatorProfile?.full_name || null,
          estimate_created_by_email: estimateCreatorProfile?.email || null,
          estimate_number: firstEstimate?.estimate_number || null,
          estimate: firstEstimate ? {
            id: firstEstimate.id,
            estimate_number: firstEstimate.estimate_number,
            status: firstEstimate.status,
            total_amount: firstEstimate.total_amount,
            jcr_number: firstEstimate.jcr_number || null,
            ready_for_accounts: firstEstimate.ready_for_accounts || false,
            created_at: firstEstimate.created_at
          } : null,
          services,
          workflowStatus: {
            requestSubmitted: !!request.created_at,
            marketingAssigned: !!request.assigned_to,
            estimateCreated: hasEstimate,
            estimateApproved: estimates?.some((e: any) => e.status === "approved"),
            invoiceGenerated: request.workflowStatus?.invoiceGenerated || false,
            invoiceSent: request.workflowStatus?.invoiceSent || false,
            paymentReceived: request.workflowStatus?.paymentReceived || false,
            paymentCompleted: request.workflowStatus?.paymentCompleted || false,
          },
        }
      }),
    )

    console.log("[v0] Sample request with services:", requestsWithEstimates[0]?.services)

    const normalizedRequests = (requestsWithEstimates || []).map((request) => ({
      ...request,
      contact_person: request.contact_person || request.client_contact || null,
      custom_client_name: request.custom_client_name || request.client_name || null,
    }))

    return NextResponse.json({
      success: true,
      data: normalizedRequests,
    })
  } catch (error) {
    console.error("[v0] Error in pest requests API:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch pest requests" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    console.log("[v0] Creating pest request with data:", body)

    const supabase = getSupabaseAdminClient()

    // Check if the requester is an HOD
    const { data: requesterProfile } = await supabase
      .from("user_profiles")
      .select("role_id, roles!user_profiles_role_id_fkey!inner(name)")
      .eq("id", body.requested_by)
      .single()

    const isHOD = (requesterProfile?.roles as any)?.name === "hod"

    const requestData: any = {
      requested_by: body.requested_by,
      client_id: body.client_id || null,
      location_id: body.location_id || null,
      service_description: body.description || body.service_description || null,
      priority: body.priority,
      status: body.status || "pending",
      assigned_to: body.assigned_to || null,
      is_from_non_staff: body.is_from_non_staff || false,
    }

    // If requester is HOD, auto-approve at HOD level so it bypasses HOD approval
    if (isHOD && !body.is_from_non_staff) {
      requestData.status = "hod-approved" // Special status for HOD requests
      requestData.hod_approved = true
      requestData.hod_approval_date = new Date().toISOString()
      requestData.hod_id = body.requested_by // HOD approved their own request
      requestData.hod_comments = "Auto-approved (Requester is HOD)"
      console.log("[v0] Auto-approving request for HOD user:", body.requested_by)
    }

    // Add staff user fields if provided
    // Note: pest_requests table does NOT have department_id column (unlike meeting_requests/card_requests)
    // Department is stored as custom_department_name text field
    if (body.custom_department_name) {
      requestData.custom_department_name = body.custom_department_name
    }
    if (body.hod_name) {
      requestData.hod_name = body.hod_name
    }
    if (body.head_of_department_id) {
      requestData.head_of_department_id = body.head_of_department_id
    }
    if (body.contact_person) {
      requestData.contact_person = body.contact_person
      requestData.client_contact = body.contact_person
    } else if (body.client_contact) {
      requestData.client_contact = body.client_contact
    }
    if (body.rank_id) {
      requestData.rank_id = body.rank_id
    }
    if (body.custom_rank_name) {
      requestData.custom_rank_name = body.custom_rank_name
    }
    if (body.custom_client_name) {
      requestData.custom_client_name = body.custom_client_name
    }
    if (body.custom_client_phone) {
      requestData.custom_client_phone = body.custom_client_phone
    }
    if (body.requested_service_date) {
      requestData.requested_service_date = body.requested_service_date
    }

    // Add non-staff user fields if provided
    if (body.requester_email) {
      requestData.requester_email = body.requester_email
    }
    if (body.facility_type) {
      requestData.facility_type = body.facility_type
    }
    if (body.number_of_rooms !== undefined && body.number_of_rooms !== null) {
      requestData.number_of_rooms = body.number_of_rooms
    }
    if (body.custom_location_name) {
      requestData.custom_location_name = body.custom_location_name
    }
    if (body.gps_latitude !== undefined && body.gps_latitude !== null) {
      requestData.gps_latitude = body.gps_latitude
    }
    if (body.gps_longitude !== undefined && body.gps_longitude !== null) {
      requestData.gps_longitude = body.gps_longitude
    }
    if (body.assigned_location_id) {
      requestData.assigned_location_id = body.assigned_location_id
    }

    // Generate unique request number
    const timestamp = Date.now()
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
    requestData.request_number = `PEST-${timestamp}-${random}`

    // Create the pest request (retry without contact_person if the column is missing)
    let currentPayload = applyOptionalColumnFallbacks({ ...requestData })
    const performInsert = (payload: Record<string, any>) =>
      supabase.from("pest_requests").insert(payload).select().single()

    let { data, error } = await performInsert(currentPayload)

    const attemptedColumns = new Set<string>()
    while (error) {
      const missingColumn = detectMissingOptionalColumn(error)
      if (!missingColumn || attemptedColumns.has(missingColumn)) break

      console.warn(`[v0] Optional column "${missingColumn}" missing in pest_requests. Retrying insert without it.`)
      attemptedColumns.add(missingColumn)
      delete currentPayload[missingColumn]
      ;({ data, error } = await performInsert(currentPayload))
    }

    if (error) {
      console.error("[v0] Error creating pest request:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    console.log("[v0] Successfully created pest request:", data.id)

    // Send confirmation email to client
    console.log("[v0] 📧 Starting email confirmation process for request:", data.id)
    try {
      let clientEmail = body.client_email || body.requester_email
      let clientName = body.client_name || body.custom_client_name || "Valued Customer"
      console.log("[v0] Initial email values - clientEmail:", clientEmail, "requested_by:", body.requested_by)
      
      // If no email provided, fetch from user profile (for staff requests)
      if (!clientEmail && body.requested_by) {
        console.log("[v0] No email in request body, fetching from user profile:", body.requested_by)
        const { data: userProfile } = await supabase
          .from("user_profiles")
          .select("email, full_name")
          .eq("id", body.requested_by)
          .maybeSingle()
        
        if (userProfile) {
          clientEmail = userProfile.email
          clientName = userProfile.full_name || clientName
          console.log("[v0] Fetched user email:", clientEmail)
        }
      }
      
      if (clientEmail) {
        console.log("[v0] Preparing to send confirmation email to:", clientEmail)
        
        // Get location name
        let locationName = body.custom_location_name || "Unknown Location"
        if (body.location_id) {
          const { data: locationData } = await supabase
            .from("locations")
            .select("name")
            .eq("id", body.location_id)
            .maybeSingle()
          if (locationData) {
            locationName = locationData.name
          }
        }

        // Get service names for email
        let serviceNames = "Pest Control Service"
        if (body.services && Array.isArray(body.services) && body.services.length > 0) {
          const serviceIds = body.services.map((s: any) => s.service_id).filter(Boolean)
          if (serviceIds.length > 0) {
            const { data: serviceTypes } = await supabase
              .from("pest_service_types")
              .select("service_name")
              .in("id", serviceIds)
            
            if (serviceTypes && serviceTypes.length > 0) {
              serviceNames = serviceTypes.map(s => s.service_name).join(", ")
            }
          }
        }

        await sendRequestSubmittedEmail({
          requestNumber: data.request_number || `REQ-${data.id}`,
          clientName,
          clientEmail,
          businessName: body.business_name,
          serviceType: serviceNames,
          location: locationName,
          requestDate: new Date().toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          }),
          priority: body.priority,
        })
        console.log("[v0] ✅ Confirmation email sent to", clientEmail)
      } else {
        console.log("[v0] ⚠️ No email address available - skipping confirmation email")
      }
    } catch (emailError) {
      console.error("[v0] ❌ Failed to send confirmation email (non-blocking):", emailError)
      // Don't fail the request if email fails
    }

    // Insert multiple services if provided
    if (body.services && Array.isArray(body.services) && body.services.length > 0) {
      const normalizedServices: ServiceInput[] = body.services.map((service: any) => ({
        service_id: service.service_id ?? service.service_type_id ?? null,
        custom_service_name: service.custom_service_name || null,
        quantity: service.quantity || 1,
        notes: service.notes || null,
      }))

      await insertPestRequestServices(supabase, data.id, normalizedServices)
      console.log("[v0] Service payload processed for request", data.id, "count:", normalizedServices.length)
    }

    // Initialize workflow for staff submissions (not non-staff and not auto-approved HOD)
    try {
      if (!requestData.is_from_non_staff && !isHOD && data?.requested_by) {
        // Get requester location for routing
        const { data: requesterProfile } = await supabase
          .from("user_profiles")
          .select("location_id")
          .eq("id", data.requested_by)
          .maybeSingle()
        
        await initializeApprovalWorkflow({
          requestType: "pest",
          requestId: data.id,
          requestedBy: data.requested_by,
          requesterLocationId: requesterProfile?.location_id || undefined,
          isNonStaff: false,
        })
      }
      // Non-staff: check if Greater Accra client
      if (requestData.is_from_non_staff && data?.requested_by) {
        const { data: location } = await supabase
          .from("locations")
          .select("region")
          .eq("id", body.assigned_location_id || body.location_id)
          .maybeSingle()
        
        await initializeApprovalWorkflow({
          requestType: "pest",
          requestId: data.id,
          requestedBy: data.requested_by,
          isNonStaff: true,
          clientRegion: location?.region || undefined,
        })
      }
    } catch (e) {
      console.warn("[Pest Request] Failed initializing workflow (non-blocking):", e)
    }

    const normalizedResponse = data
      ? {
          ...data,
          contact_person: data.contact_person || data.client_contact || requestData.contact_person || null,
          custom_client_name: data.custom_client_name || data.client_name || requestData.custom_client_name || null,
        }
      : data

    return NextResponse.json({ success: true, data: normalizedResponse })
  } catch (error: any) {
    console.error("[v0] Error in pest request creation:", error)
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create pest request" },
      { status: 500 },
    )
  }
}
