import { type NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"
import { updateWorkflowStatus } from "@/lib/workflow-status"

/**
 * POST /api/pest-requests/[id]/assign
 * Assign a pest request to one or more marketing staff members
 * Supports multiple assignments for pest requests only
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if user is Marketing Head at Head Office
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select(
        "id, role_id, location_id, roles!user_profiles_role_id_fkey(name), locations!user_profiles_location_id_fkey(type)",
      )
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const locationType = (userProfile.locations as any)?.type || ""

    const isHeadOfficeLocation = locationType === "head-office"
    const hasAssignmentAccess =
      roleName === "marketing-head-office" || (roleName === "marketing-head" && isHeadOfficeLocation)

    if (!hasAssignmentAccess) {
      return NextResponse.json(
        { error: "Only Head Office marketing leadership can assign pest requests" },
        { status: 403 },
      )
    }

    // Parse request body
    const body = await request.json()
    const { assigned_to, notes } = body

    if (!assigned_to || (Array.isArray(assigned_to) && assigned_to.length === 0)) {
      return NextResponse.json({ error: "At least one staff member must be assigned" }, { status: 400 })
    }

    // Verify pest request exists and check its location
    const { data: pestRequest, error: fetchError } = await supabase
      .from("pest_requests")
      .select(`
        id, 
        location_id, 
        is_from_non_staff,
        locations!pest_requests_location_id_fkey(type, name)
      `)
      .eq("id", id)
      .single()

    if (fetchError || !pestRequest) {
      return NextResponse.json({ error: "Pest request not found" }, { status: 404 })
    }

    const requestLocationType = (pestRequest.locations as any)?.type || ""
    const requestLocationName = (pestRequest.locations as any)?.name || ""
    const isRequestFromHeadOffice = requestLocationType === "head-office"

    if (!isRequestFromHeadOffice && hasAssignmentAccess) {
      return NextResponse.json(
        {
          error: "Regional Restriction",
          message: `This pest request is from ${requestLocationName} (${requestLocationType}). Head Office Marketing can view this request but cannot assign it. Regional Marketing staff at ${requestLocationName} must handle this request.`,
          success: false,
        },
        { status: 403 },
      )
    }

    // Support both single and multiple assignments
    const assignedStaffIds = Array.isArray(assigned_to) ? assigned_to : [assigned_to]

    // Get pest request location details
    const { data: requestLocation } = await supabase
      .from("locations")
      .select("id, type")
      .eq("id", pestRequest.location_id)
      .single()

    const isPestRequestFromHeadOffice = requestLocation?.type === "head-office"

    // Verify all staff members exist and are marketing staff
    for (const staffId of assignedStaffIds) {
      const { data: staff } = await supabase
        .from("user_profiles")
        .select(`
          id, 
          location_id,
          roles!user_profiles_role_id_fkey(name),
          locations!user_profiles_location_id_fkey(type)
        `)
        .eq("id", staffId)
        .single()

      if (!staff) {
        return NextResponse.json({ error: `Staff member ${staffId} not found` }, { status: 404 })
      }

      const staffRole = (staff.roles as any)?.name || ""
      const staffLocationType = (staff.locations as any)?.type || ""
      const isMarketingStaff = [
        "marketing-head",
        "marketing-head-office",
        "marketing-staff-ho",
        "marketing-regional",
      ].includes(staffRole)

      if (!isMarketingStaff) {
        return NextResponse.json({ error: `User ${staffId} is not a marketing staff member` }, { status: 400 })
      }

      // CRITICAL: Head office marketing users cannot be assigned non-head office pest requests
      const isHeadOfficeMarketingUser =
        staffRole === "marketing-head-office" ||
        staffRole === "marketing-staff-ho" ||
        (staffRole === "marketing-head" && staffLocationType === "head-office")

      if (isHeadOfficeMarketingUser && !isPestRequestFromHeadOffice) {
        return NextResponse.json(
          {
            error: `Head office marketing staff cannot be assigned to requests from other locations. This request is from ${requestLocation?.type || "regional"} location.`,
            success: false,
          },
          { status: 403 },
        )
      }
    }

    // Create assignments for each staff member
    const assignments = assignedStaffIds.map((staffId) => ({
      request_type: "pest",
      pest_request_id: id,
      assigned_to: staffId,
      assigned_by: authUser.id,
      location_id: pestRequest.location_id,
      status: "assigned",
      notes: notes || null,
    }))

    const { data: createdAssignments, error: assignError } = await supabase
      .from("marketing_team_assignments")
      .insert(assignments)
      .select(`
        *,
        assigned_to_user:user_profiles!marketing_team_assignments_assigned_to_fkey(
          id,
          full_name,
          email
        )
      `)

    if (assignError) {
      console.error("[Assign Pest Request] Error creating assignments:", assignError)
      return NextResponse.json({ error: assignError.message }, { status: 500 })
    }

    // Update pest request status to show it's assigned
    const assignedToNames = createdAssignments
      .map((a: any) => a.assigned_to_user?.full_name)
      .filter(Boolean)
      .join(", ")

    const { error: updateError } = await supabase
      .from("pest_requests")
      .update({
        status: "assigned",
        assigned_to: assignedStaffIds[0], // Primary assignee (first one)
        current_workflow_stage: "assigned",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (updateError) {
      console.error("[Assign Pest Request] Error updating pest request:", updateError)
      // Don't fail if update fails - assignments were created
    }

    // Update workflow status
    try {
      const { data: userProfile } = await supabase
        .from("user_profiles")
        .select("full_name")
        .eq("id", authUser.id)
        .single()

      await updateWorkflowStatus(
        id,
        "assigned",
        authUser.id,
        userProfile?.full_name || "Marketing Head",
        `Assigned to: ${assignedToNames}`,
      )
    } catch (workflowError) {
      console.warn("[Assign Pest Request] Workflow update failed (non-blocking):", workflowError)
    }

    return NextResponse.json({
      success: true,
      message: `Request assigned to ${assignedToNames}`,
      data: createdAssignments,
    })
  } catch (error: any) {
    console.error("[Assign Pest Request] Error:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}

/**
 * GET /api/pest-requests/[id]/assign
 * Get all assignments for a pest request
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: assignments, error } = await supabase
      .from("marketing_team_assignments")
      .select(`
        *,
        assigned_to_user:user_profiles!marketing_team_assignments_assigned_to_fkey(
          id,
          full_name,
          email,
          phone
        ),
        assigned_by_user:user_profiles!marketing_team_assignments_assigned_by_fkey(
          id,
          full_name,
          email
        )
      `)
      .eq("pest_request_id", id)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("[Get Assignments] Error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: assignments || [] })
  } catch (error: any) {
    console.error("[Get Assignments] Error:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}
