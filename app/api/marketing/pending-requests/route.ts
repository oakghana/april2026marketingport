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

    // Get marketing user's role and location
    const { data: marketingProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select(`
        location_id, 
        full_name,
        roles!user_profiles_role_id_fkey!inner(name),
        locations!user_profiles_location_id_fkey(id, name, region, type)
      `)
      .eq("id", user.id)
      .maybeSingle()

    if (profileError || !marketingProfile) {
      console.error("[Marketing Pending] Error fetching profile:", profileError)
      return NextResponse.json(
        { success: false, error: "Failed to fetch profile" },
        { status: 500 }
      )
    }

    const roleName = (marketingProfile.roles as any)?.name || ""
    const locationType = (marketingProfile.locations as any)?.type || ""
    const locationId = marketingProfile.location_id
    const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office"].includes(roleName)
    const isRegionalMarketing = roleName === "marketing-regional"

    if (!isHeadOfficeMarketing && !isRegionalMarketing) {
      return NextResponse.json({
        success: true,
        data: { pest: [], meeting: [], card: [] },
        message: "User is not a marketing role",
      })
    }

    console.log(
      `[Marketing Pending] Fetching requests for: ${roleName}, Location: ${locationId}, Type: ${locationType}`
    )

    // Build queries based on role
    // HO Marketing Head sees ALL Head Office pending requests regardless of HOD approval
    // Regional Marketing sees ALL regional requests (no HOD approval gate)

    let pestQuery = supabase
      .from("pest_requests")
      .select(`
        *,
        requested_by_user:user_profiles!requested_by(
          id,
          full_name,
          email,
          location_id,
          department_id,
          locations!user_profiles_location_id_fkey(id, name, region, type)
        ),
        location:locations(id, name, region, type)
      `)
      .eq("is_from_non_staff", false)
      .eq("status", "pending")
      .eq("marketing_approved", false)

      .eq("marketing_approved", false)

    // Filter by location type and user location
    if (isHeadOfficeMarketing) {
      // Head Office Marketing Head: Only see Head Office requests
      // We'll filter client-side after fetching
    } else if (isRegionalMarketing && locationId) {
      // Regional marketing: Only see own location requests
      // Note: We can't directly filter on nested relationship, so we'll filter after fetch
    }

    pestQuery = pestQuery.order("created_at", { ascending: false })

    const { data: pestRequests, error: pestError } = await pestQuery

    if (pestError) {
      console.error("[Marketing Pending] Error fetching pest requests:", pestError)
    }

    // Filter requests based on location type
    const filteredPestRequests = (pestRequests || []).filter((req) => {
      const requesterLocationData = (req.requested_by_user as any)?.locations
      const locationType = requesterLocationData?.type || ""
      const locationName = requesterLocationData?.name || ""
      const requesterLocationId = (req.requested_by_user as any)?.location_id

      if (isHeadOfficeMarketing) {
        // Head Office Marketing Head: Only Head Office requests
        return locationType === "head-office" || 
               locationName?.toLowerCase().includes("head office") || 
               locationName?.toLowerCase().includes("accra")
      } else if (isRegionalMarketing) {
        // Regional Marketing: Only own location requests
        return requesterLocationId === locationId
      }
      
      return false
    })

    // Fetch services for pest requests
    const pestRequestsWithServices = await Promise.all(
      (filteredPestRequests || []).map(async (request) => {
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
        requested_by_user:user_profiles!requested_by(
          id,
          full_name,
          email,
          location_id,
          department_id,
          locations!user_profiles_location_id_fkey(id, name, region, type)
        ),
        location:locations(id, name, region, type)
      `)
      .eq("status", "pending")
      .eq("marketing_approved", false)

    meetingQuery = meetingQuery.order("created_at", { ascending: false })

    const { data: meetingRequests, error: meetingError } = await meetingQuery

    if (meetingError) {
      console.error("[Marketing Pending] Error fetching meeting requests:", meetingError)
    }

    // Filter meeting requests by location
    const filteredMeetingRequests = (meetingRequests || []).filter((req) => {
      const requesterLocationData = (req.requested_by_user as any)?.locations
      const locationType = requesterLocationData?.type || ""
      const locationName = requesterLocationData?.name || ""
      const requesterLocationId = (req.requested_by_user as any)?.location_id

      if (isHeadOfficeMarketing) {
        return locationType === "head-office" || 
               locationName?.toLowerCase().includes("head office") || 
               locationName?.toLowerCase().includes("accra")
      } else if (isRegionalMarketing) {
        return requesterLocationId === locationId
      }
      
      return false
    })

    // Fetch card requests
    let cardQuery = supabase
      .from("card_requests")
      .select(`
        *,
        requested_by_user:user_profiles!requested_by(
          id,
          full_name,
          email,
          location_id,
          department_id,
          locations!user_profiles_location_id_fkey(id, name, region, type)
        ),
        location:locations(id, name, region, type)
      `)
      .eq("status", "pending")
      .eq("marketing_approved", false)

    cardQuery = cardQuery.order("created_at", { ascending: false })

    const { data: cardRequests, error: cardError } = await cardQuery

    if (cardError) {
      console.error("[Marketing Pending] Error fetching card requests:", cardError)
    }

    // Filter card requests by location
    const filteredCardRequests = (cardRequests || []).filter((req) => {
      const requesterLocationData = (req.requested_by_user as any)?.locations
      const locationType = requesterLocationData?.type || ""
      const locationName = requesterLocationData?.name || ""
      const requesterLocationId = (req.requested_by_user as any)?.location_id

      if (isHeadOfficeMarketing) {
        return locationType === "head-office" || 
               locationName?.toLowerCase().includes("head office") || 
               locationName?.toLowerCase().includes("accra")
      } else if (isRegionalMarketing) {
        return requesterLocationId === locationId
      }
      
      return false
    })

    const totalCount =
      (pestRequestsWithServices?.length || 0) +
      (filteredMeetingRequests?.length || 0) +
      (filteredCardRequests?.length || 0)

    console.log(
      `[Marketing Pending] Found ${totalCount} requests (Pest: ${pestRequestsWithServices?.length || 0}, Meeting: ${filteredMeetingRequests?.length || 0}, Card: ${filteredCardRequests?.length || 0}) - Role: ${roleName}`
    )

    return NextResponse.json({
      success: true,
      data: {
        pest: pestRequestsWithServices || [],
        meeting: filteredMeetingRequests || [],
        card: filteredCardRequests || [],
      },
      marketing_info: {
        role: roleName,
        location_id: locationId,
        is_head_office: isHeadOfficeMarketing,
        scope: isHeadOfficeMarketing ? "all_locations" : "own_location",
        total_pending: totalCount,
      },
    })
  } catch (error: any) {
    console.error("[Marketing Pending] Error:", error)
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
