import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

// Force dynamic rendering
export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")
    
    const sessionSupabase = await createClient()
    const adminSupabase = getSupabaseAdminClient()

    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      console.log("[v0] API called with params - userId: null role: null assignedOnly: false")
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    console.log("[v0] Staff stats - Authenticated user:", authUser.id)

    // Get user profile with location
    const { data: userProfile } = await adminSupabase
      .from("user_profiles")
      .select("id, full_name, location_id, role_id, roles!user_profiles_role_id_fkey(name), locations!user_profiles_location_id_fkey(type)")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const locationType = (userProfile.locations as any)?.type || ""
    
    const isRegionalMarketing = roleName === "regional-marketing"
    const isHeadOffice =
      locationType === "head_office" || ["marketing-head", "marketing-head-office", "admin", "director"].includes(roleName)
    const isHOMarketingStaff = roleName === "marketing-staff-ho"
    const userLocationId = userProfile.location_id

    // Special dashboard for HO Marketing Staff - show assigned requests
    if (isHOMarketingStaff) {
      // Fetch pest requests assigned to this user
      const { data: assignedPestRequests } = await adminSupabase
        .from("pest_requests")
        .select(`
          id,
          request_id,
          status,
          priority,
          requested_service_date,
          created_at,
          clients!pest_requests_client_id_fkey(name),
          locations!pest_requests_location_id_fkey(name)
        `)
        .eq("assigned_to", authUser.id)
        .order("created_at", { ascending: false })
        .limit(10)

      // Fetch meeting requests assigned to this user
      const { data: assignedMeetingRequests } = await adminSupabase
        .from("meeting_requests")
        .select(`
          id,
          request_id,
          status,
          priority,
          meeting_date,
          created_at,
          clients!meeting_requests_client_id_fkey(name),
          locations!meeting_requests_location_id_fkey(name)
        `)
        .eq("assigned_to", authUser.id)
        .order("created_at", { ascending: false })
        .limit(10)

      // Fetch flight requests assigned to this user
      const { data: assignedFlightRequests } = await adminSupabase
        .from("flight_requests")
        .select(`
          id,
          request_id,
          status,
          priority,
          departure_date,
          created_at,
          user_profiles!flight_requests_user_id_fkey(full_name)
        `)
        .eq("assigned_to", authUser.id)
        .order("created_at", { ascending: false })
        .limit(10)

      // Fetch hotel requests assigned to this user
      const { data: assignedHotelRequests } = await adminSupabase
        .from("hotel_requests")
        .select(`
          id,
          request_id,
          status,
          priority,
          check_in_date,
          created_at,
          user_profiles!hotel_requests_user_id_fkey(full_name)
        `)
        .eq("assigned_to", authUser.id)
        .order("created_at", { ascending: false })
        .limit(10)

      const pestRequests = assignedPestRequests || []
      const meetingRequests = assignedMeetingRequests || []
      const flightRequests = assignedFlightRequests || []
      const hotelRequests = assignedHotelRequests || []

      const totalAssigned = pestRequests.length + meetingRequests.length + flightRequests.length + hotelRequests.length

      const pendingCount = [
        ...pestRequests.filter(r => r.status === "pending"),
        ...meetingRequests.filter(r => r.status === "pending"),
        ...flightRequests.filter(r => r.status === "pending"),
        ...hotelRequests.filter(r => r.status === "pending"),
      ].length

      const inProgressCount = [
        ...pestRequests.filter(r => r.status === "in-progress"),
        ...meetingRequests.filter(r => r.status === "in-progress"),
        ...flightRequests.filter(r => r.status === "in-progress"),
        ...hotelRequests.filter(r => r.status === "in-progress"),
      ].length

      const completedCount = [
        ...pestRequests.filter(r => r.status === "completed" || r.status === "approved"),
        ...meetingRequests.filter(r => r.status === "completed" || r.status === "approved"),
        ...flightRequests.filter(r => r.status === "completed" || r.status === "approved"),
        ...hotelRequests.filter(r => r.status === "completed" || r.status === "approved"),
      ].length

      const highPriorityCount = [
        ...pestRequests.filter(r => r.priority === "urgent" || r.priority === "high"),
        ...meetingRequests.filter(r => r.priority === "urgent" || r.priority === "high"),
        ...flightRequests.filter(r => r.priority === "urgent" || r.priority === "high"),
        ...hotelRequests.filter(r => r.priority === "urgent" || r.priority === "high"),
      ].length

      return NextResponse.json({
        user: {
          id: userProfile.id,
          name: userProfile.full_name,
          role: roleName,
        },
        isHOMarketingStaff: true,
        metrics: {
          totalAssigned,
          pending: pendingCount,
          inProgress: inProgressCount,
          completed: completedCount,
          highPriority: highPriorityCount,
        },
        requests: {
          pest: pestRequests,
          meeting: meetingRequests,
          flight: flightRequests,
          hotel: hotelRequests,
        },
        breakdown: {
          pestRequests: pestRequests.length,
          meetingRequests: meetingRequests.length,
          flightRequests: flightRequests.length,
          hotelRequests: hotelRequests.length,
        },
      })
    }

    // Original logic for other staff
    let requestQuery = adminSupabase.from("pest_requests").select("id, status").eq("requested_by", userProfile.id)

    if (isRegionalMarketing && !isHeadOffice && userLocationId) {
      requestQuery = requestQuery.eq("location_id", userLocationId)
    }

    const { data: requests } = await requestQuery

    const myRequests = requests?.length || 0
    const pendingRequests = requests?.filter((r) => r.status === "pending" || r.status === "submitted").length || 0
    const approvedRequests = requests?.filter((r) => r.status === "approved").length || 0

    // Fetch meeting requests for the user
    const { data: meetingRequests } = await adminSupabase
      .from("meeting_requests")
      .select("id, status")
      .eq("requested_by", userProfile.id)

    const myMeetingRequests = meetingRequests?.length || 0
    const pendingMeetingRequests = meetingRequests?.filter((r) => r.status === "pending" || r.status === "submitted").length || 0
    const approvedMeetingRequests = meetingRequests?.filter((r) => r.status === "approved" || r.status === "hod-approved").length || 0

    // Fetch card requests for the user
    const { data: cardRequests } = await adminSupabase
      .from("card_requests")
      .select("id, status")
      .eq("requested_by", userProfile.id)

    const myCardRequests = cardRequests?.length || 0
    const pendingCardRequests = cardRequests?.filter((r) => r.status === "pending" || r.status === "submitted").length || 0
    const approvedCardRequests = cardRequests?.filter((r) => r.status === "approved" || r.status === "hod-approved").length || 0

    // Combine all request stats
    return NextResponse.json({
      myRequests: myRequests + myMeetingRequests + myCardRequests,
      pendingRequests: pendingRequests + pendingMeetingRequests + pendingCardRequests,
      approvedRequests: approvedRequests + approvedMeetingRequests + approvedCardRequests,
      pestRequests: myRequests,
      meetingRequests: myMeetingRequests,
      cardRequests: myCardRequests,
      isHOMarketingStaff: false,
    })
  } catch (error) {
    console.error("Error fetching staff stats:", error)
    return NextResponse.json({ error: "Failed to fetch statistics" }, { status: 500 })
  }
}
