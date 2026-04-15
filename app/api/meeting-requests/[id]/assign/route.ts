import { NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

/**
 * POST /api/meeting-requests/[id]/assign
 * Assign a meeting request to a marketing staff member (single assignment only)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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
      .select("id, role_id, location_id, roles(name), locations(type)")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    const roleName = ((userProfile.roles as any)?.name || "").toLowerCase().replace(/[\s_]+/g, '-')
    const locationType = ((userProfile.locations as any)?.type || "").toLowerCase().replace(/[\s_]+/g, '-')
    
    // Check if user is marketing head (any variant)
    const isMarketingHead = roleName.includes("marketing") && roleName.includes("head")
    const isHeadOffice = locationType.includes("head") && locationType.includes("office")
    const isAdmin = ["admin", "director"].includes(roleName)

    if (!isAdmin && (!isMarketingHead || !isHeadOffice)) {
      console.log("[Assign Meeting] Permission check failed:", { 
        roleName, 
        locationType, 
        isMarketingHead, 
        isHeadOffice,
        isAdmin,
        originalRole: (userProfile.roles as any)?.name,
        originalLocation: (userProfile.locations as any)?.type
      })
      return NextResponse.json({ error: "Only Marketing Head at Head Office can assign requests" }, { status: 403 })
    }

    // Parse request body
    const body = await request.json()
    const { assigned_to, notes } = body

    if (!assigned_to) {
      return NextResponse.json({ error: "Staff member must be assigned" }, { status: 400 })
    }

    // Verify meeting request exists
    const { data: meetingRequest, error: fetchError } = await supabase
      .from("meeting_requests")
      .select("id, location_id")
      .eq("id", id)
      .single()

    if (fetchError || !meetingRequest) {
      return NextResponse.json({ error: "Meeting request not found" }, { status: 404 })
    }

    // Verify staff member exists and is marketing staff
    const { data: staff } = await supabase
      .from("user_profiles")
      .select("id, full_name, email, roles(name)")
      .eq("id", assigned_to)
      .single()

    if (!staff) {
      return NextResponse.json({ error: "Staff member not found" }, { status: 404 })
    }

    const staffRole = (staff.roles as any)?.name || ""
    const isMarketingStaff = ["marketing-head", "marketing-head-office", "marketing-staff-ho", "marketing-regional"].includes(staffRole)
    
    if (!isMarketingStaff) {
      return NextResponse.json({ error: "Selected user is not a marketing staff member" }, { status: 400 })
    }

    // Check if meeting request is already assigned
    const { data: existingAssignment } = await supabase
      .from("marketing_team_assignments")
      .select("id, assigned_to_user:user_profiles!marketing_team_assignments_assigned_to_fkey(full_name)")
      .eq("request_type", "meeting")
      .eq("meeting_request_id", id)
      .maybeSingle()

    if (existingAssignment) {
      const existingStaffName = (existingAssignment as any).assigned_to_user?.full_name || "another staff member"
      return NextResponse.json({ 
        error: `This meeting request is already assigned to ${existingStaffName}. Please unassign first.` 
      }, { status: 400 })
    }

    // Create assignment
    const { data: createdAssignment, error: assignError } = await supabase
      .from("marketing_team_assignments")
      .insert({
        request_type: "meeting",
        meeting_request_id: id,
        assigned_to: assigned_to,
        assigned_by: authUser.id,
        location_id: meetingRequest.location_id,
        status: "assigned",
        notes: notes || null,
      })
      .select(`
        *,
        assigned_to_user:user_profiles!marketing_team_assignments_assigned_to_fkey(
          id,
          full_name,
          email
        )
      `)
      .single()

    if (assignError) {
      console.error("[Assign Meeting Request] Error creating assignment:", assignError)
      return NextResponse.json({ error: assignError.message }, { status: 500 })
    }

    // Update meeting request status to show it's assigned
    const { error: updateError } = await supabase
      .from("meeting_requests")
      .update({
        status: "assigned",
        assigned_to: assigned_to,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (updateError) {
      console.error("[Assign Meeting Request] Error updating meeting request:", updateError)
      // Don't fail if update fails - assignment was created
    }

    return NextResponse.json({
      success: true,
      message: `Request assigned to ${staff.full_name}`,
      data: createdAssignment,
    })
  } catch (error: any) {
    console.error("[Assign Meeting Request] Error:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}

/**
 * GET /api/meeting-requests/[id]/assign
 * Get assignment for a meeting request
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { data: assignment, error } = await supabase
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
      .eq("request_type", "meeting")
      .eq("meeting_request_id", id)
      .maybeSingle()

    if (error) {
      console.error("[Get Meeting Assignment] Error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: assignment })
  } catch (error: any) {
    console.error("[Get Meeting Assignment] Error:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}

/**
 * DELETE /api/meeting-requests/[id]/assign
 * Unassign a meeting request
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    // Check if user is Marketing Head
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("roles(name), locations(type)")
      .eq("id", authUser.id)
      .single()

    const roleName = (userProfile?.roles as any)?.name || ""
    const locationType = (userProfile?.locations as any)?.type || ""
    
    // Normalize location type (handle spaces and hyphens)
    const normalizedLocationType = locationType.toLowerCase().replace(/\s+/g, '-')
    
    const isMarketingHead = roleName === "marketing-head" || roleName === "marketing-head-office"
    const isHeadOffice = normalizedLocationType.includes("head-office")

    if (!isMarketingHead || !isHeadOffice) {
      return NextResponse.json({ error: "Only Marketing Head at Head Office can unassign requests" }, { status: 403 })
    }

    // Delete assignment
    const { error: deleteError } = await supabase
      .from("marketing_team_assignments")
      .delete()
      .eq("request_type", "meeting")
      .eq("meeting_request_id", id)

    if (deleteError) {
      console.error("[Unassign Meeting Request] Error:", deleteError)
      return NextResponse.json({ error: deleteError.message }, { status: 500 })
    }

    // Update meeting request status
    const { error: updateError } = await supabase
      .from("meeting_requests")
      .update({
        status: "pending",
        assigned_to: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (updateError) {
      console.error("[Unassign Meeting Request] Error updating status:", updateError)
    }

    return NextResponse.json({
      success: true,
      message: "Assignment removed successfully",
    })
  } catch (error: any) {
    console.error("[Unassign Meeting Request] Error:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}
