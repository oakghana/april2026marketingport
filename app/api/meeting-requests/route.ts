import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase/server"
import { initializeApprovalWorkflow } from "@/lib/workflow"

export async function GET(request: NextRequest) {
  try {
    console.log("[Meeting Requests API] Fetching meeting requests...")
    const sessionSupabase = await getSupabaseServerClient()
    const supabase = getSupabaseAdminClient()

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")
    const assignedOnly = searchParams.get("assignedOnly") === "true"

    // Get current user for location filtering
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    console.log("[Meeting Requests API] Auth user:", authUser?.id, "| Assigned only:", assignedOnly)

    // Fetch meeting requests with requester information
    let query = supabase
      .from("meeting_requests")
      .select(`
        *,
        requester:user_profiles!meeting_requests_requested_by_fkey(
          full_name,
          email,
          location_id
        )
      `)
      .order("created_at", { ascending: false })

    // Apply location filter for regional users
    if (authUser) {
      const { data: userProfile } = await supabase
        .from("user_profiles")
        .select("id, location_id, roles(name)")
        .eq("id", authUser.id)
        .single()

      // Get location type separately
      let locationType = ""
      if (userProfile?.location_id) {
        const { data: locationData } = await supabase
          .from("locations")
          .select("type")
          .eq("id", userProfile.location_id)
          .single()
        locationType = locationData?.type || ""
      }

      if (userProfile) {
        const roleName = (userProfile.roles as any)?.name || ""
        const userLocationId = userProfile.location_id

        // Head office roles see all locations
        const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office"].includes(roleName)
        const isHeadOffice = locationType === "head-office" || isHeadOfficeMarketing || ["admin", "director"].includes(roleName)
        
        // Regional marketing and regional managers are filtered by location
        // Check for both "hod" role at regional location OR "regional-manager" role
        const isRegionalMarketing = roleName.includes("regional") && roleName.includes("marketing") && locationType !== "head-office"
        const isRegionalManager = (roleName === "hod" || roleName === "regional-manager") && locationType !== "head-office"

        // Regional users can only see requests from their location
        if ((isRegionalMarketing || isRegionalManager) && userLocationId) {
          console.log("[Meeting Requests API] Applying location filter for regional user:", userLocationId)
          // Filter by location_id in the meeting_requests table
          query = query.eq("location_id", userLocationId)
        }

        // Filter by assigned requests for marketing staff when assignedOnly=true
        if (assignedOnly && userId && ["marketing-staff", "marketing-staff-ho", "regional-marketing"].includes(roleName)) {
          query = query.eq("assigned_to", userId)
          console.log("[Meeting Requests API] Filtering by assigned requests for user:", userId)
        }

        // Staff and similar roles (including clients) can only see their own requests
        // NOTE: Regional managers should see ALL requests from their location, not just their own
        if (["staff", "accounts", "client", "non-staff"].includes(roleName)) {
          query = query.eq("requested_by", authUser.id)
        }
        
        // Head office HOD sees all locations
        if (roleName === "hod" && locationType === "head-office") {
          console.log("[Meeting Requests API] Head office HOD - sees all locations")
        }
      }
    }

    const { data, error } = await query

    if (error) {
      console.error("[Meeting Requests API] Error fetching meeting requests:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    console.log("[Meeting Requests API] Successfully fetched", data?.length || 0, "meeting requests")
    return NextResponse.json({ success: true, data: data || [] })
  } catch (error) {
    console.error("Error in meeting requests API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
  const rawBody = await request.json()
  const body = rawBody as Record<string, unknown>

  console.log("[Meeting Requests API] Incoming payload keys:", Object.keys(body || {}))

  const allowedFields = [
      "request_number",
      "title",
      "description",
      "meeting_date",
      "duration_hours",
      "location",
      "location_id",
      "custom_location",
      "meeting_type_id",
      "custom_meeting_type",
      "custom_department",
      "department_id",
      "requested_by",
      "rank_id",
      "custom_rank",
      "attendees",
      "attendee_count",
      "estimated_cost",
      "agenda",
      "special_requirements",
      "status",
      "notes",
      "hod_id",
      "hod_approved",
      "hod_approval_date",
      "hod_comments",
      "marketing_approved",
      "marketing_approval_date",
      "assigned_to",
      "assigned_at",
      "assignment_notes",
      "require_water",
      "require_snack",
      "require_chocolate",
      "require_lunch",
    ] as const

    const generateRequestNumber = () => {
      const timestamp = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14)
      const suffix = Math.floor(Math.random() * 1000)
        .toString()
        .padStart(3, "0")
      return `MTG-${timestamp}-${suffix}`
    }

    const sanitizedInput: Record<string, unknown> = {}
    allowedFields.forEach((field) => {
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        sanitizedInput[field] = body[field]
      }
    })

    const requestedBy = sanitizedInput.requested_by as string | null | undefined

    if (!requestedBy) {
      return NextResponse.json({ error: "Missing requester" }, { status: 400 })
    }

    // Check if the requester is an HOD
    const { data: requesterProfile } = await supabase
      .from("user_profiles")
      .select("role_id, roles!user_profiles_role_id_fkey!inner(name)")
  .eq("id", requestedBy)
      .single()

    const isHOD = (requesterProfile?.roles as any)?.name === "hod"

    // If requester is HOD, auto-approve at HOD level
  const insertData: Record<string, unknown> = { ...sanitizedInput }
    const requestNumber = typeof insertData["request_number"] === "string" ? insertData["request_number"].trim() : ""
    if (!requestNumber) {
      insertData["request_number"] = generateRequestNumber()
    } else {
      insertData["request_number"] = requestNumber
    }

    if (!insertData["status"]) {
      insertData["status"] = "pending"
    }
  console.log("[Meeting Requests API] Sanitized insert keys:", Object.keys(insertData))
    if (isHOD) {
      insertData.status = "hod-approved" // Special status for HOD requests
      insertData.hod_approved = true
      insertData.hod_approval_date = new Date().toISOString()
      insertData.hod_id = requestedBy
      insertData.hod_comments = "Auto-approved (Requester is HOD)"
      console.log("[Meeting Request] Auto-approving request for HOD user:", requestedBy)
    }

    const { data, error } = await supabase
      .from("meeting_requests")
      .insert([insertData])
      .select()
      .single()

    if (error) {
      console.error("[v0] Error creating meeting request:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Initialize workflow for non-HOD staff submissions
    try {
      if (!isHOD && data?.requested_by) {
        // Get requester location for routing
        const { data: requesterProfile } = await supabase
          .from("user_profiles")
          .select("location_id")
          .eq("id", data.requested_by)
          .maybeSingle()
        
        await initializeApprovalWorkflow({
          requestType: "meeting",
          requestId: data.id,
          requestedBy: data.requested_by,
          requesterLocationId: requesterProfile?.location_id || undefined,
          isNonStaff: false,
        })
      }
    } catch (e) {
      console.warn("[Meeting Request] Failed initializing workflow (non-blocking):", e)
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Error in meeting-requests POST:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
