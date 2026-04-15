import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient()

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile to check permissions
    const { data: profile } = await supabase
      .from("user_profiles")
      .select("role, department")
      .eq("user_id", user.id)
      .single()

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 })
    }

    // Permission check - allow admin, director, hod, and head office marketing
    const allowedRoles = ["admin", "director", "hod"]
    const isHeadOfficeMarketing = profile.role === "marketing" && profile.department === "head_office"

    if (!allowedRoles.includes(profile.role) && !isHeadOfficeMarketing) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 })
    }

    // Build the query based on user role
    let query = supabase.from("pest_control_requests").select(`
        id,
        jcr_number,
        client_name,
        client_email,
        client_phone,
        business_name,
        location,
        request_type,
        priority,
        status,
        created_at,
        updated_at,
        estimated_by,
        hod_approved_by,
        director_approved_by,
        staff_member,
        estimates!left(
          id,
          amount,
          top_management_protocol_applied
        ),
        work_assignments!left(
          assigned_to,
          status,
          marketing_user:user_profiles!work_assignments_assigned_to_fkey(
            full_name
          )
        )
      `)

    // Apply role-based filtering
    if (profile.role === "marketing" && profile.department === "head_office") {
      // Marketing can see approved requests
      query = query.in("status", ["hod_approved", "director_approved", "completed"])
    } else if (profile.role === "hod") {
      // HOD can see requests from their department/location
      // Add location-based filtering if needed
    }
    // Admin and director can see all

    const { data: requests, error } = await query.order("created_at", { ascending: false })

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Format the data for frontend consumption
    const formattedRequests = (requests || []).map((request) => ({
      id: request.id,
      request_type: request.request_type,
      jcr_number: request.jcr_number,
      client_name: request.client_name,
      client_email: request.client_email,
      client_phone: request.client_phone,
      business_name: request.business_name,
      location: request.location,
      status: request.status,
      priority: request.priority || "medium",
      estimated_by: request.estimated_by,
      hod_approved_by: request.hod_approved_by,
      director_approved_by: request.director_approved_by,
      staff_member: request.staff_member,
      created_at: request.created_at,
      updated_at: request.updated_at,
      amount: request.estimates && request.estimates.length > 0 ? request.estimates[0].amount : null,
      top_management_protocol_applied:
        request.estimates && request.estimates.length > 0 ? request.estimates[0].top_management_protocol_applied : null,
      assignment_status:
        request.work_assignments && request.work_assignments.length > 0 ? request.work_assignments[0].status : null,
      assigned_to:
        request.work_assignments && request.work_assignments.length > 0
          ? request.work_assignments[0].marketing_user?.full_name
          : null,
    }))

    return NextResponse.json({ success: true, data: formattedRequests })
  } catch (error: any) {
    console.error("Server error:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error.message,
      },
      { status: 500 },
    )
  }
}
