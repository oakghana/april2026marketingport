import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { initializeApprovalWorkflow } from "@/lib/workflow"

function parseCardRequestNotes(notes: unknown) {
  if (!notes || typeof notes !== "string") return {}

  try {
    const parsed = JSON.parse(notes)
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

function hydrateCardRequest(record: any) {
  const parsedNotes: any = parseCardRequestNotes(record?.notes)

  return {
    ...record,
    employee_name: record?.employee_name || parsedNotes.employee_name || "",
    job_title: record?.job_title || parsedNotes.job_title || "",
    department: record?.department || parsedNotes.department || "",
    quantity: String(record?.quantity || parsedNotes.quantity || ""),
    phone: record?.phone || parsedNotes.phone || "",
    email: record?.email || parsedNotes.email || "",
    urgency: record?.urgency || parsedNotes.urgency || "standard",
    design_notes: record?.design_notes || parsedNotes.design_notes || "",
    amount: Number(record?.requested_amount ?? parsedNotes.amount ?? 0),
  }
}

function buildFormNotes(body: any) {
  return JSON.stringify({
    employee_name: body.employee_name || "",
    job_title: body.job_title || "",
    department: body.department || "",
    quantity: body.quantity || "",
    phone: body.phone || "",
    email: body.email || "",
    urgency: body.urgency || "standard",
    design_notes: body.design_notes || "",
    card_type: body.card_type || "",
    purpose: body.purpose || "",
    amount: Number(body.amount || 0),
  })
}

export async function GET(request: NextRequest) {
  try {
    console.log("[Card Requests API] Fetching card requests...")
    const supabase = getSupabaseAdminClient()
    const { getSupabaseServerClient } = await import("@/lib/supabase/server")
    const sessionSupabase = await getSupabaseServerClient()

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")
    const assignedOnly = searchParams.get("assignedOnly") === "true"

    // Get current user for role-based filtering
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    console.log("[Card Requests API] Auth user:", authUser?.id, "| Assigned only:", assignedOnly)

    // Fetch card requests with requester information
    let query = supabase
      .from("card_requests")
      .select(`
        *,
        requester:user_profiles!card_requests_requested_by_fkey(
          full_name,
          email,
          phone,
          rank,
          departments!user_profiles_department_id_fkey(
            name
          ),
          locations!user_profiles_location_id_fkey(
            name
          )
        )
      `)
      .order("created_at", { ascending: false })

    // Apply role-based and location-based filtering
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

      console.log("[Card Requests API] User profile:", userProfile)

      if (userProfile) {
        const roleName = (userProfile.roles as any)?.name || ""
        const userLocationId = userProfile.location_id
        
        console.log("[Card Requests API] User role:", roleName, "| Location type:", locationType)

        // Head office roles see all locations
        const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office"].includes(roleName)
        const isHeadOffice = locationType === "head-office" || isHeadOfficeMarketing || ["admin", "director"].includes(roleName)
        
        // Regional marketing and regional managers are filtered by location
        // Check for both "hod" role at regional location OR "regional-manager" role
        const isRegionalMarketing = roleName === "marketing-regional" && !isHeadOffice
        const isRegionalManager = (roleName === "hod" || roleName === "regional-manager") && locationType !== "head-office"

        // Regional users can only see requests from their location
        if ((isRegionalMarketing || isRegionalManager) && userLocationId) {
          console.log("[Card Requests API] Applying location filter for regional user:", userLocationId)
          // Filter by the requester's location via the join
          query = query.eq("requester.locations.id", userLocationId)
        }

        // Filter by assigned requests for marketing staff when assignedOnly=true
        if (assignedOnly && userId && ["marketing-staff", "marketing-staff-ho", "regional-marketing"].includes(roleName)) {
          query = query.eq("assigned_to", userId)
          console.log("[Card Requests API] Filtering by assigned requests for user:", userId)
        }

        // Staff and client-facing roles should only see their own submissions
        // NOTE: Regional managers should see ALL requests from their location, not just their own
        if (["staff", "accounts", "client", "non-staff"].includes(roleName)) {
          query = query.eq("requested_by", authUser.id)
          console.log("[Card Requests API] Filtering by user ID:", authUser.id)
        }
        
        // Head office HOD sees all locations
        if (roleName === "hod" && locationType === "head-office") {
          console.log("[Card Requests API] Head office HOD - sees all locations")
        }
      }
    }

    const { data, error } = await query

    if (error) {
      console.error("[Card Requests API] Error fetching card requests:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const hydratedData = (data || []).map(hydrateCardRequest)

    console.log("[Card Requests API] Successfully fetched", hydratedData.length, "card requests")
    return NextResponse.json({ success: true, data: hydratedData })
  } catch (error) {
    console.error("[Card Requests API] Error in card requests API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const body = await request.json()

    console.log("[Card Requests API] POST request with body:", body)

    // Check if the requester is an HOD
    const { data: requesterProfile } = await supabase
      .from("user_profiles")
      .select("role_id, roles!user_profiles_role_id_fkey!inner(name)")
      .eq("id", body.requested_by)
      .single()

    const isHOD = (requesterProfile?.roles as any)?.name === "hod"
    const serializedNotes = buildFormNotes(body)

    const validPayload: any = {
      request_number: body.request_number,
      card_type: body.card_type,
      purpose: body.purpose,
      requested_amount: body.amount || 0,
      requested_by: body.requested_by,
      status: "pending",
      employee_name: body.employee_name,
      job_title: body.job_title,
      department: body.department,
      quantity: body.quantity,
      phone: body.phone,
      email: body.email,
      urgency: body.urgency,
      design_notes: body.design_notes,
      notes: serializedNotes,
    }

    const legacyPayload: any = {
      request_number: body.request_number,
      card_type: body.card_type,
      purpose: body.purpose,
      requested_amount: body.amount || 0,
      requested_by: body.requested_by,
      status: "pending",
      notes: serializedNotes,
    }

    // If requester is HOD, auto-approve at HOD level
    if (isHOD) {
      validPayload.status = "hod-approved"
      validPayload.hod_approved = true
      validPayload.hod_approval_date = new Date().toISOString()
      validPayload.hod_id = body.requested_by
      validPayload.hod_comments = "Auto-approved (Requester is HOD)"

      legacyPayload.status = "hod-approved"
      legacyPayload.hod_approved = true
      legacyPayload.hod_approval_date = validPayload.hod_approval_date
      legacyPayload.hod_id = body.requested_by
      legacyPayload.hod_comments = "Auto-approved (Requester is HOD)"

      console.log("[Card Request] Auto-approving request for HOD user:", body.requested_by)
    }

    let { data, error } = await supabase
      .from("card_requests")
      .insert([validPayload])
      .select()
      .single()

    if (error && error.code === "PGRST204") {
      console.warn("[Card Requests API] Falling back to legacy card_requests schema using notes JSON")
      const retry = await supabase
        .from("card_requests")
        .insert([legacyPayload])
        .select()
        .single()

      data = retry.data
      error = retry.error
    }

    if (error) {
      console.error("[v0] Error creating card request:", error)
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
          requestType: "card",
          requestId: data.id,
          requestedBy: data.requested_by,
          requesterLocationId: requesterProfile?.location_id || undefined,
          isNonStaff: false,
        })
      }
    } catch (e) {
      console.warn("[Card Request] Failed initializing workflow (non-blocking):", e)
    }

    return NextResponse.json({ success: true, data: hydrateCardRequest(data) })
  } catch (error) {
    console.error("[v0] Error in card-requests POST:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
