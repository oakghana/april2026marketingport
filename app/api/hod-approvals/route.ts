import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  try {
    const sessionSupabase = await createClient()
    const {
      data: { user },
    } = await sessionSupabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const supabase = getSupabaseAdminClient()
    
    // Parse query parameters for filtering
    const { searchParams } = new URL(request.url)
    const statusFilter = searchParams.get("status") || "all" // "all", "pending", "approved", "rejected"

    // Get HOD's department, location, and check if location is head office
    const { data: hodProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select(`
        department_id, 
        location_id, 
        full_name,
        locations!user_profiles_location_id_fkey(id, name, region, type)
      `)
      .eq("id", user.id)
      .maybeSingle()

    if (profileError) {
      console.error("[HOD Approvals] Error fetching HOD profile:", profileError)
      return NextResponse.json(
        { success: false, error: "Failed to fetch HOD profile" },
        { status: 500 }
      )
    }

    if (!hodProfile) {
      console.error("[HOD Approvals] No profile found for user:", user.id)
      return NextResponse.json(
        { 
          success: true, 
          data: { pest: [], meeting: [], card: [] },
          hod_info: { is_head_office: false, scope: "none", message: "No profile found" }
        },
        { status: 200 }
      )
    }

    const { department_id, location_id } = hodProfile
    const locationType = (hodProfile.locations as any)?.type || ""
    const isHeadOffice = locationType === "head-office"

    if (!department_id || !location_id) {
      return NextResponse.json({
        success: true,
        data: {
          pest: [],
          meeting: [],
          card: [],
        },
        message: "HOD profile missing department or location",
      })
    }

    console.log(
      `[HOD Approvals] Fetching requests for HOD: ${user.id}, Department: ${department_id}, Location: ${location_id}, Is Head Office: ${isHeadOffice}`
    )

    // Build query for pest requests
    // First, get all user IDs from the same department
    const { data: deptUsers, error: deptUsersError } = await supabase
      .from("user_profiles")
      .select("id")
      .eq("department_id", department_id)

    if (deptUsersError) {
      console.error("[HOD Approvals] Error fetching department users:", deptUsersError)
    }

    const deptUserIds = (deptUsers || []).map((u) => u.id).filter((id) => id !== user.id)

    if (deptUserIds.length === 0) {
      console.log("[HOD Approvals] No users found in department:", department_id)
      // Return empty results early
      return NextResponse.json({
        success: true,
        data: {
          pest: [],
          meeting: [],
          card: [],
        },
        hod_info: {
          department_id,
          location_id,
          is_head_office: isHeadOffice,
          scope: isHeadOffice ? "all_locations" : "own_location",
          total_pending: 0,
        },
      })
    }

    // Now fetch pest requests from those users
    let pestQuery = supabase
      .from("pest_requests")
      .select(`
        *,
        requested_by_user:user_profiles!pest_requests_requested_by_fkey(
          id,
          full_name,
          email,
          department_id,
          location_id,
          departments!user_profiles_department_id_fkey(
            id,
            name
          ),
          locations!user_profiles_location_id_fkey(
            id,
            name,
            region,
            type
          )
        )
      `)
      .in("requested_by", deptUserIds)
      .eq("is_from_non_staff", false)

    // Apply status filters
    if (statusFilter === "pending") {
      pestQuery = pestQuery.eq("status", "pending").is("hod_approved", null)
    } else if (statusFilter === "approved") {
      pestQuery = pestQuery.eq("hod_approved", true)
    } else if (statusFilter === "rejected") {
      pestQuery = pestQuery.eq("hod_approved", false)
    }
    // If "all", don't filter by status or hod_approved

    // Regional HODs only see their location; Head Office HODs see all locations
    if (!isHeadOffice) {
      // Filter by user location after we get the results
      pestQuery = pestQuery
    }

    pestQuery = pestQuery.order("created_at", { ascending: false })

    let { data: pestRequests, error: pestError } = await pestQuery

    if (pestError) {
      console.error("[HOD Approvals] Error fetching pest requests:", pestError)
    }

    // Filter by location if not head office
    if (!isHeadOffice && pestRequests) {
      pestRequests = pestRequests.filter(
        (req: any) => req.requested_by_user?.location_id === location_id
      )
    }

    if (pestError) {
      console.error("[HOD Approvals] Error fetching pest requests:", pestError)
    }

    // Fetch services for pest requests
    const pestRequestsWithServices = await Promise.all(
      (pestRequests || []).map(async (request) => {
        const { data: services } = await supabase
          .from("pest_request_services")
          .select(`
            id,
            service_id,
            custom_service_name,
            quantity,
            notes,
            pest_service_types(id, service_name)
          `)
          .eq("pest_request_id", request.id)

        return {
          ...request,
          services: services || [],
        }
      })
    )

    // Fetch meeting requests
    let meetingQuery = supabase
      .from("meeting_requests")
      .select(`
        *,
        requested_by_user:user_profiles!meeting_requests_requested_by_fkey(
          id,
          full_name,
          email,
          department_id,
          location_id,
          departments!user_profiles_department_id_fkey(
            id,
            name
          ),
          locations!user_profiles_location_id_fkey(
            id,
            name,
            region,
            type
          )
        )
      `)
      .in("requested_by", deptUserIds)

    // Apply status filters for meeting requests
    if (statusFilter === "pending") {
      meetingQuery = meetingQuery.eq("status", "pending").is("hod_approved", null)
    } else if (statusFilter === "approved") {
      meetingQuery = meetingQuery.eq("hod_approved", true)
    } else if (statusFilter === "rejected") {
      meetingQuery = meetingQuery.eq("hod_approved", false)
    }

    meetingQuery = meetingQuery.order("created_at", { ascending: false })

    let { data: meetingRequests, error: meetingError } = await meetingQuery

    if (meetingError) {
      console.error("[HOD Approvals] Error fetching meeting requests:", meetingError)
    }

    // Filter by location if not head office
    if (!isHeadOffice && meetingRequests) {
      meetingRequests = meetingRequests.filter(
        (req: any) => req.requested_by_user?.location_id === location_id
      )
    }

    // Fetch card requests
    let cardQuery = supabase
      .from("card_requests")
      .select(`
        *,
        requested_by_user:user_profiles!card_requests_requested_by_fkey(
          id,
          full_name,
          email,
          department_id,
          location_id,
          departments!user_profiles_department_id_fkey(
            id,
            name
          ),
          locations!user_profiles_location_id_fkey(
            id,
            name,
            region,
            type
          )
        )
      `)
      .in("requested_by", deptUserIds)

    // Apply status filters for card requests
    if (statusFilter === "pending") {
      cardQuery = cardQuery.eq("status", "pending").is("hod_approved", null)
    } else if (statusFilter === "approved") {
      cardQuery = cardQuery.eq("hod_approved", true)
    } else if (statusFilter === "rejected") {
      cardQuery = cardQuery.eq("hod_approved", false)
    }

    cardQuery = cardQuery.order("created_at", { ascending: false })

    let { data: cardRequests, error: cardError } = await cardQuery

    if (cardError) {
      console.error("[HOD Approvals] Error fetching card requests:", cardError)
    }

    // Filter by location if not head office
    if (!isHeadOffice && cardRequests) {
      cardRequests = cardRequests.filter(
        (req: any) => req.requested_by_user?.location_id === location_id
      )
    }

    const totalCount =
      (pestRequestsWithServices?.length || 0) +
      (meetingRequests?.length || 0) +
      (cardRequests?.length || 0)

    console.log(
      `[HOD Approvals] Found ${totalCount} pending requests (Pest: ${pestRequestsWithServices?.length || 0}, Meeting: ${meetingRequests?.length || 0}, Card: ${cardRequests?.length || 0}) - Head Office: ${isHeadOffice}`
    )

    return NextResponse.json({
      success: true,
      data: {
        pest: pestRequestsWithServices || [],
        meeting: meetingRequests || [],
        card: cardRequests || [],
      },
      hod_info: {
        department_id,
        location_id,
        is_head_office: isHeadOffice,
        scope: isHeadOffice ? "all_locations" : "own_location",
        total_pending: totalCount,
      },
    })
  } catch (error: any) {
    console.error("[HOD Approvals] Error:", error)
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
