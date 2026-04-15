import { NextResponse } from "next/server"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")
    const userRole = searchParams.get("userRole") || ""

    console.log("[Dashboard Metrics] Request received - UserId:", userId, "Role:", userRole)

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 })
    }

    // Use admin client to bypass RLS for reading data
    const supabaseAdmin = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    )

    // Get user profile with location and role
    const { data: userProfile, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .select("id, location_id, role_id, roles(name)")
      .eq("id", userId)
      .single()

    if (!userProfile) {
      console.error("[Dashboard Metrics] User profile not found for:", userId, "Error:", profileError)
      // Return empty metrics instead of error for better UX
      return NextResponse.json({
        success: true,
        metrics: {
          requests: { total: 0, assigned: 0, pending: 0, inProgress: 0, completed: 0, staff: 0, client: 0, recent: 0 },
          estimates: { total: 0, pending: 0, approved: 0, rejected: 0, value: 0, recent: 0 },
          assignments: { total: 0, pest: 0, flight: 0, hotel: 0 },
          travel: {
            pendingFlights: 0,
            pendingHotels: 0,
            pendingCards: 0,
            pendingProtocols: 0,
            approvedFlights: 0,
            approvedHotels: 0,
            approvedCards: 0,
            approvedProtocols: 0,
            totalFlights: 0,
            totalHotels: 0,
            totalCards: 0,
            totalProtocols: 0,
          },
        },
        recentActivity: [],
      })
    }

    const isHeadOffice =
      userRole.includes("head-office") ||
      userRole.includes("marketing-head") ||
      userRole === "marketing-head-office" ||
      userRole === "marketing-staff-ho"
    const isRegional = userRole.includes("regional-marketing") || userRole.includes("marketing-regional")

    // Fetch pest requests based on role
    let pestQuery = supabaseAdmin
      .from("pest_requests")
      .select("id, status, assigned_to, location_id, created_at, is_from_non_staff")

    if (isRegional && userProfile.location_id) {
      // Regional marketing sees all requests in their location
      pestQuery = pestQuery.eq("location_id", userProfile.location_id)
    } else if (!isHeadOffice) {
      // Regular marketing staff see only assigned requests
      pestQuery = pestQuery.eq("assigned_to", userId)
    }
    // Head office sees all requests (no filter)

    const { data: pestRequests, error: pestError } = await pestQuery
    console.log("[Dashboard Metrics] Pest requests fetched:", pestRequests?.length || 0, "Error:", pestError)

    // Fetch meeting requests based on role
    let meetingQuery = supabaseAdmin
      .from("meeting_requests")
      .select("id, status, requested_by, location_id, created_at")

    if (isRegional && userProfile.location_id) {
      meetingQuery = meetingQuery.eq("location_id", userProfile.location_id)
    } else if (!isHeadOffice) {
      meetingQuery = meetingQuery.eq("requested_by", userId)
    }
    // Head office sees all meeting requests (no filter)

    const { data: meetingRequests } = await meetingQuery

    // Fetch estimates - Regional marketing should see all estimates in their location
    // For regional users, we need to check both direct location_id AND estimates linked to pest requests in their location
    let estimates: any[] = []
    let estimatesError: any = null

    if (isRegional && userProfile.location_id) {
      // Get estimates directly by location_id
      const { data: directEstimates, error: directError } = await supabaseAdmin
        .from("estimates_table")
        .select("id, status, prepared_by, location_id, created_at, total_amount, ho_marketing_approval_status, pest_request_id")
        .eq("location_id", userProfile.location_id)

      // Also get pest request IDs in this location to find linked estimates
      // Use pestRequests (the raw data from DB) not pestReqs which is defined later
      const pestRequestIds = (pestRequests || []).map((pr: any) => pr.id).filter(Boolean)
      
      let linkedEstimates: any[] = []
      if (pestRequestIds.length > 0) {
        const { data: estByPest } = await supabaseAdmin
          .from("estimates_table")
          .select("id, status, prepared_by, location_id, created_at, total_amount, ho_marketing_approval_status, pest_request_id")
          .in("pest_request_id", pestRequestIds)
        linkedEstimates = estByPest || []
      }

      // Merge and dedupe estimates
      const allEstimates = [...(directEstimates || []), ...linkedEstimates]
      const seenIds = new Set<string>()
      estimates = allEstimates.filter((est) => {
        if (seenIds.has(est.id)) return false
        seenIds.add(est.id)
        return true
      })
      estimatesError = directError
      
      console.log("[Dashboard Metrics] Regional estimates - Direct:", directEstimates?.length || 0, "Linked:", linkedEstimates.length, "Total:", estimates.length)
    } else if (!isHeadOffice) {
      const { data: userEstimates, error: userError } = await supabaseAdmin
        .from("estimates_table")
        .select("id, status, prepared_by, location_id, created_at, total_amount, ho_marketing_approval_status, pest_request_id")
        .eq("prepared_by", userId)
      estimates = userEstimates || []
      estimatesError = userError
    } else {
      // Head office sees all
      const { data: allEstimates, error: allError } = await supabaseAdmin
        .from("estimates_table")
        .select("id, status, prepared_by, location_id, created_at, total_amount, ho_marketing_approval_status, pest_request_id")
      estimates = allEstimates || []
      estimatesError = allError
    }

    console.log("[Dashboard Metrics] Estimates fetched:", estimates?.length || 0, "Error:", estimatesError, "UserLocation:", userProfile.location_id)

    // Fetch marketing assignments
    const { data: assignments } = await supabaseAdmin
      .from("marketing_team_assignments")
      .select("id, assigned_to, request_type, created_at")
      .eq("assigned_to", userId)

    // Fetch flight, hotel, card, and protocol requests with role-based filtering
    const flightQuery = supabaseAdmin.from("flight_requests").select("id, status, created_at")

    const hotelQuery = supabaseAdmin.from("hotel_requests").select("id, status, created_at")

    const cardQuery = supabaseAdmin.from("card_requests").select("id, status, created_at")

    const protocolQuery = supabaseAdmin.from("protocol_requests").select("id, status, created_at")

    // Travel requests (flight, hotel, card) are head office only - no location filtering needed
    // Protocol requests are HO-only, so no location filter

    const { data: flightRequests, error: flightError } = await flightQuery
    const { data: hotelRequests, error: hotelError } = await hotelQuery
    const { data: cardRequests, error: cardError } = await cardQuery

    console.log("[Dashboard Metrics] Travel data:", {
      flights: flightRequests?.length || 0,
      hotels: hotelRequests?.length || 0,
      cards: cardRequests?.length || 0,
      flightError,
      hotelError,
      cardError,
    })

    // Only fetch protocol requests if user is HO marketing
    const { data: protocolRequests } = isHeadOffice ? await protocolQuery : { data: [] }
    console.log("[Dashboard Metrics] Protocol requests:", protocolRequests?.length || 0)

    // Calculate metrics
    const pestReqs = pestRequests || []
    const meetingReqs = meetingRequests || []
    const requests = [...pestReqs, ...meetingReqs] // Combine all requests
    const estimatesList = estimates || []
    const assignmentsList = assignments || []
    const flights = flightRequests || []
    const hotels = hotelRequests || []
    const cards = cardRequests || []
    const protocols = protocolRequests || []

    // Debug: Log all pest request statuses
    console.log("[Dashboard Metrics] Pest request statuses:", pestReqs.map((r: any) => ({ id: r.id, status: r.status, assigned_to: r.assigned_to })))

    // Request metrics
    const totalRequests = requests.length

    // Only count requests still actively assigned (not moved to later stages)
    const activelyAssignedRequests = pestReqs.filter(
      (r: any) =>
        r.assigned_to === userId &&
        ![
          "estimate_approved",
          "invoice_generated",
          "invoice_sent",
          "payment_partial",
          "payment_completed",
          "completed",
        ].includes(r.status),
    ).length

    // Pending requests: new requests that need attention (not yet assigned or just approved by HOD)
    const pendingRequests = requests.filter((r: any) => 
      r.status === "pending" || 
      r.status === "hod-approved" ||
      r.status === "new" ||
      r.status === "submitted"
    ).length

    // In progress: requests that are being actively worked on (estimate generated/sent)
    const inProgressRequests = requests.filter(
      (r: any) =>
        r.status === "in_progress" ||
        r.status === "assigned" ||
        r.status === "estimate_draft" ||
        r.status === "estimate_sent" ||
        r.status === "estimate_generated" ||
        r.status === "sent_to_regional_accounts" ||
        r.status === "sent_to_accounts" ||
        r.status === "invoice_generated" ||
        r.status === "awaiting_approval"
    ).length

    console.log("[Dashboard Metrics] Request breakdown - Pending:", pendingRequests, "InProgress:", inProgressRequests, "Total:", totalRequests)

    const completedRequests = requests.filter(
      (r: any) => r.status === "completed" || r.status === "payment_completed",
    ).length

    const staffRequests = pestReqs.filter((r: any) => r.is_from_non_staff === true).length
    const clientRequests = pestReqs.filter((r: any) => r.is_from_non_staff === false).length

    // Estimate metrics
    const totalEstimates = estimatesList.length
    const pendingEstimates = estimatesList.filter(
      (e) => e.status === "pending" || e.ho_marketing_approval_status === "pending",
    ).length
    const approvedEstimates = estimatesList.filter((e) => e.ho_marketing_approval_status === "approved").length
    const rejectedEstimates = estimatesList.filter((e) => e.ho_marketing_approval_status === "rejected").length
    const estimatesValue = estimatesList.reduce((sum, e) => {
      const amount = Number.parseFloat(e.total_amount || "0")
      console.log("[Dashboard Metrics] Adding estimate value:", e.id, amount)
      return sum + amount
    }, 0)
    console.log("[Dashboard Metrics] Total estimates value:", estimatesValue, "from", estimatesList.length, "estimates")

    // Assignment metrics
    const totalAssignments = assignmentsList.length
    const pestAssignments = assignmentsList.filter((a) => a.request_type === "pest").length
    const flightAssignments = assignmentsList.filter((a) => a.request_type === "flight").length
    const hotelAssignments = assignmentsList.filter((a) => a.request_type === "hotel").length

    // Travel metrics
    const pendingFlights = flights.filter((f) => f.status === "pending").length
    const pendingHotels = hotels.filter((h) => h.status === "pending").length
    const pendingCards = cards.filter((c) => c.status === "pending").length
    const pendingProtocols = protocols.filter((p) => p.status === "pending").length
    const approvedFlights = flights.filter((f) => f.status === "approved").length
    const approvedHotels = hotels.filter((h) => h.status === "approved").length
    const approvedCards = cards.filter((c) => c.status === "approved").length
    const approvedProtocols = protocols.filter((p) => p.status === "approved").length
    const totalFlights = flights.length
    const totalHotels = hotels.length
    const totalCards = cards.length
    const totalProtocols = protocols.length

    // Recent activity (last 7 days)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    const recentRequests = requests.filter((r: any) => new Date(r.created_at) >= sevenDaysAgo).length
    const recentEstimates = estimatesList.filter((e) => new Date(e.created_at) >= sevenDaysAgo).length

    // Get top 5 recent requests for the activity feed
    const recentRequestsList = requests
      .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 5)

    console.log("[Dashboard Metrics] Final metrics:", {
      totalRequests,
      totalEstimates,
      totalFlights,
      totalHotels,
      totalCards,
      pendingFlights,
      pendingHotels,
      pendingCards,
    })

    return NextResponse.json({
      success: true,
      metrics: {
        requests: {
          total: totalRequests,
          assigned: activelyAssignedRequests,
          pending: pendingRequests,
          inProgress: inProgressRequests,
          completed: completedRequests,
          staff: staffRequests,
          client: clientRequests,
          recent: recentRequests,
        },
        estimates: {
          total: totalEstimates,
          pending: pendingEstimates,
          approved: approvedEstimates,
          rejected: rejectedEstimates,
          value: estimatesValue,
          recent: recentEstimates,
        },
        assignments: {
          total: totalAssignments,
          pest: pestAssignments,
          flight: flightAssignments,
          hotel: hotelAssignments,
        },
        travel: {
          pendingFlights,
          pendingHotels,
          pendingCards,
          pendingProtocols,
          approvedFlights,
          approvedHotels,
          approvedCards,
          approvedProtocols,
          totalFlights,
          totalHotels,
          totalCards,
          totalProtocols,
        },
      },
      recentActivity: recentRequestsList,
    })
  } catch (error: any) {
    console.error("[v0] Error fetching marketing dashboard metrics:", error)
    return NextResponse.json({ error: "Failed to fetch dashboard metrics", details: error.message }, { status: 500 })
  }
}
