import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Get current user
    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser()
    if (authError || !authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile with role, location, and department
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select(`
        id,
        location_id,
        department_id,
        roles!user_profiles_role_id_fkey!inner(name),
        locations!user_profiles_location_id_fkey(id, name, type),
        departments!user_profiles_department_id_fkey(id, department_name)
      `)
      .eq("id", authUser.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 })
    }

    const rolesArray = profile.roles as unknown as Array<{ name: string }>
    const locationsData = profile.locations as unknown as { id: number; name: string; type: string } | null
    const departmentsData = profile.departments as unknown as { id: number; department_name: string } | null

    const roleName = rolesArray?.[0]?.name
    const locationType = locationsData?.type
    const locationId = profile.location_id
    const departmentId = profile.department_id

    // Only HODs can access this endpoint
    if (roleName !== "hod") {
      return NextResponse.json({ error: "Forbidden - HOD access only" }, { status: 403 })
    }

    // HODs ONLY see requests from:
    // 1. Head Office location (location_id = 1 OR type = 'head-office')
    // 2. THEIR department (department_id matches)
    const isHeadOfficeHOD = locationType === "head-office" || locationId === 1

    if (!isHeadOfficeHOD) {
      // Regional HODs don't use this system - they have no approval workflow
      return NextResponse.json({
        meeting_requests: { pending: 0, approved: 0, rejected: 0 },
        card_requests: { pending: 0, approved: 0, rejected: 0 },
        pest_requests: { pending: 0, approved: 0, rejected: 0 },
        total_pending: 0,
        message: "Regional office staff requests go directly to regional marketing",
      })
    }

    if (!departmentId) {
      return NextResponse.json({ error: "No department assigned" }, { status: 400 })
    }

    // Count meeting requests awaiting HOD approval (from Head Office staff in HOD's department)
    // Need to fetch and filter by requester's location since there's no requester_location_id column
    const { data: meetingRequests, error: meetingError } = await supabase
      .from("meeting_requests")
      .select(`
        id,
        request_status,
        requested_by_user:user_profiles!meeting_requests_requested_by_fkey(location_id)
      `)
      .eq("department_id", departmentId)
      .in("request_status", ["hod_review", "hod_approved", "hod_rejected"])

    const meetingPending =
      meetingRequests?.filter(
        (req: any) => req.request_status === "hod_review" && req.requested_by_user?.location_id === 1,
      ).length || 0

    const meetingApproved =
      meetingRequests?.filter(
        (req: any) => req.request_status === "hod_approved" && req.requested_by_user?.location_id === 1,
      ).length || 0

    const meetingRejected =
      meetingRequests?.filter(
        (req: any) => req.request_status === "hod_rejected" && req.requested_by_user?.location_id === 1,
      ).length || 0

    // Count card requests awaiting HOD approval
    const { data: cardRequests, error: cardError } = await supabase
      .from("card_requests")
      .select(`
        id,
        request_status,
        requested_by_user:user_profiles!card_requests_requested_by_fkey(location_id)
      `)
      .eq("department_id", departmentId)
      .in("request_status", ["hod_review", "hod_approved", "hod_rejected"])

    const cardPending =
      cardRequests?.filter(
        (req: any) => req.request_status === "hod_review" && req.requested_by_user?.location_id === 1,
      ).length || 0

    const cardApproved =
      cardRequests?.filter(
        (req: any) => req.request_status === "hod_approved" && req.requested_by_user?.location_id === 1,
      ).length || 0

    const cardRejected =
      cardRequests?.filter(
        (req: any) => req.request_status === "hod_rejected" && req.requested_by_user?.location_id === 1,
      ).length || 0

    // Count pest requests awaiting HOD approval
    const { data: pestRequests, error: pestError } = await supabase
      .from("pest_requests")
      .select(`
        id,
        request_status,
        requested_by_user:user_profiles!pest_requests_requested_by_fkey(location_id)
      `)
      .eq("department_id", departmentId)
      .in("request_status", ["hod_review", "hod_approved", "hod_rejected"])

    const pestPending =
      pestRequests?.filter(
        (req: any) => req.request_status === "hod_review" && req.requested_by_user?.location_id === 1,
      ).length || 0

    const pestApproved =
      pestRequests?.filter(
        (req: any) => req.request_status === "hod_approved" && req.requested_by_user?.location_id === 1,
      ).length || 0

    const pestRejected =
      pestRequests?.filter(
        (req: any) => req.request_status === "hod_rejected" && req.requested_by_user?.location_id === 1,
      ).length || 0

    const stats = {
      meeting_requests: {
        pending: meetingPending,
        approved: meetingApproved,
        rejected: meetingRejected,
      },
      card_requests: {
        pending: cardPending,
        approved: cardApproved,
        rejected: cardRejected,
      },
      pest_requests: {
        pending: pestPending,
        approved: pestApproved,
        rejected: pestRejected,
      },
      total_pending: meetingPending + cardPending + pestPending,
      department: departmentsData?.department_name,
      location: locationsData?.name,
    }

    return NextResponse.json(stats)
  } catch (error: any) {
    console.error("[HOD Stats API] Error:", error)
    return NextResponse.json({ error: "Failed to fetch HOD statistics", details: error.message }, { status: 500 })
  }
}
