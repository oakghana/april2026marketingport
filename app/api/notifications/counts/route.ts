import { type NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")
    const roleName = searchParams.get("role")

    if (!userId || !roleName) {
      return NextResponse.json({ error: "Missing user credentials" }, { status: 400 })
    }

    const adminClient = getSupabaseAdminClient()

    // Initialize counts
    const counts = {
      pestRequests: 0,
      meetingRequests: 0,
      cardRequests: 0,
      flightRequests: 0,
      hotelRequests: 0,
      approvals: 0,
      hodApprovals: 0,
      regionalHodApprovals: 0,
      regionalHodEstimateApprovals: 0,
      directorApprovals: 0,
      directorDiscountApprovals: 0,
      estimates: 0,
      notifications: 0,
    }

    // Get user profile for location and department filtering
    const { data: userProfile } = await adminClient
      .from("user_profiles")
      .select(`
        id,
        department_id, 
        location_id,
        locations!user_profiles_location_id_fkey!inner(id, name, type, region)
      `)
      .eq("id", userId)
      .single()

    const locationType = (userProfile?.locations as any)?.type || ""
    const isHeadOffice = locationType === "head-office"

    // Count logic varies by role
    if (roleName === "staff" || roleName === "non-staff") {
      // For staff/non-staff: Count their own pending requests
      try {
        const { count: pestCount } = await adminClient
          .from("pest_requests")
          .select("*", { count: "exact", head: true })
          .eq("requested_by", userId)
          .in("status", ["pending", "hod-approved"])

        counts.pestRequests = pestCount || 0
      } catch (error) {
        console.error("Error counting pest requests:", error)
      }

      try {
        const { count: meetingCount } = await adminClient
          .from("meeting_requests")
          .select("*", { count: "exact", head: true })
          .eq("requested_by", userId)
          .in("status", ["pending", "hod-approved"])

        counts.meetingRequests = meetingCount || 0
      } catch (error) {
        console.error("Error counting meeting requests:", error)
      }

      try {
        const { count: cardCount } = await adminClient
          .from("card_requests")
          .select("*", { count: "exact", head: true })
          .eq("requested_by", userId)
          .in("status", ["pending", "hod-approved"])

        counts.cardRequests = cardCount || 0
      } catch (error) {
        console.error("Error counting card requests:", error)
      }
    } else if (roleName === "hod") {
      // For HOD: Count pending requests needing their approval BY REQUEST TYPE
      if (userProfile?.location_id && userProfile?.department_id) {
        try {
          // Get all user IDs from HOD's department (excluding HOD themselves)
          const { data: deptUsers } = await adminClient
            .from("user_profiles")
            .select("id")
            .eq("department_id", userProfile.department_id)
            .neq("id", userId)

          const deptUserIds = (deptUsers || []).map((u) => u.id)

          if (deptUserIds.length > 0) {
            // Pest requests: Count by department users
            const { count: pestApprovalCount } = await adminClient
              .from("pest_requests")
              .select("*", { count: "exact", head: true })
              .in("requested_by", deptUserIds)
              .eq("status", "pending")
              .is("hod_approved", null)
              .eq("is_from_non_staff", false)

            // Meeting requests: Count by department users
            const { count: meetingApprovalCount } = await adminClient
              .from("meeting_requests")
              .select("*", { count: "exact", head: true })
              .in("requested_by", deptUserIds)
              .eq("status", "pending")
              .is("hod_approved", null)

            // Card requests: Count by department users
            const { count: cardApprovalCount } = await adminClient
              .from("card_requests")
              .select("*", { count: "exact", head: true })
              .in("requested_by", deptUserIds)
              .eq("status", "pending")
              .is("hod_approved", null)

            // Store individual counts for sidebar badges
            counts.pestRequests = pestApprovalCount || 0
            counts.meetingRequests = meetingApprovalCount || 0
            counts.cardRequests = cardApprovalCount || 0
            
            // Total for main approvals badge
            counts.hodApprovals = (pestApprovalCount || 0) + (meetingApprovalCount || 0) + (cardApprovalCount || 0)
          }
        } catch (error) {
          console.error("Error counting HOD approvals:", error)
        }

        // Count team assignments awaiting regional HOD approval
        try {
          const { count: regionalTeamAssignments } = await adminClient
            .from("pest_requests")
            .select("*", { count: "exact", head: true })
            .eq("awaiting_regional_hod_approval", true)
            .eq("status", "team-assigned")
            .eq("location_id", userProfile.location_id)
            .is("regional_hod_approved", null)

          counts.regionalHodApprovals = regionalTeamAssignments || 0
        } catch (error) {
          console.error("Error counting regional HOD team assignment approvals:", error)
        }

        // Count estimates awaiting regional HOD approval
        try {
          const { count: regionalEstimateApprovals } = await adminClient
            .from("pest_control_estimates")
            .select("*", { count: "exact", head: true })
            .eq("status", "awaiting_regional_hod_estimate_approval")
            .eq("sent_to_regional_hod", true)
            .is("regional_hod_estimate_approved", null)

          // Filter by location through pest_request
          let locationFilteredCount = 0
          if (regionalEstimateApprovals && regionalEstimateApprovals > 0) {
            const { data: estimates } = await adminClient
              .from("pest_control_estimates")
              .select("pest_request_id")
              .eq("status", "awaiting_regional_hod_estimate_approval")
              .eq("sent_to_regional_hod", true)
              .is("regional_hod_estimate_approved", null)

            for (const estimate of estimates || []) {
              const { data: pestRequest } = await adminClient
                .from("pest_requests")
                .select("location_id")
                .eq("id", estimate.pest_request_id)
                .single()

              if (pestRequest?.location_id === userProfile.location_id) {
                locationFilteredCount++
              }
            }
          }

          counts.regionalHodEstimateApprovals = locationFilteredCount
        } catch (error) {
          console.error("Error counting regional HOD estimate approvals:", error)
        }
      }
    } else if (roleName === "marketing-head-office" || roleName === "marketing-head") {
      // For Marketing Head: Count ALL head office requests (regardless of HOD approval)
      // This gives them visibility to prepare ahead of approvals
      try {
        let pestQuery = adminClient
          .from("pest_requests")
          .select("*", { count: "exact", head: true })

        // Head office marketing sees all requests from head office locations
        if (userProfile?.location_id) {
          // Get all head office location IDs
          const { data: headOfficeLocations } = await adminClient
            .from("locations")
            .select("id")
            .eq("type", "head-office")

          const headOfficeLocationIds = (headOfficeLocations || []).map(l => l.id)
          
          if (headOfficeLocationIds.length > 0) {
            pestQuery = pestQuery.in("location_id", headOfficeLocationIds)
          }
        }

        const { count: pestCount } = await pestQuery
        counts.pestRequests = pestCount || 0
      } catch (error) {
        console.error("Error counting pest requests:", error)
      }

      try {
        const { count: meetingCount } = await adminClient
          .from("meeting_requests")
          .select("*", { count: "exact", head: true })

        counts.meetingRequests = meetingCount || 0
      } catch (error) {
        console.error("Error counting meeting requests:", error)
      }

      try {
        const { count: cardCount } = await adminClient
          .from("card_requests")
          .select("*", { count: "exact", head: true })

        counts.cardRequests = cardCount || 0
      } catch (error) {
        console.error("Error counting card requests:", error)
      }

      try {
        const { count: nonStaffCount } = await adminClient
          .from("pest_requests")
          .select("*", { count: "exact", head: true })
          .eq("is_from_non_staff", true)

        counts.approvals = nonStaffCount || 0
      } catch (error) {
        console.error("Error counting non-staff requests:", error)
      }
    } else if (roleName === "regional-marketing" || roleName === "marketing-staff") {
      // For regular marketing staff: Count ONLY requests assigned to them
      // This ensures the badge reflects their actual workload
      try {
        const { count: pestCount } = await adminClient
          .from("pest_requests")
          .select("*", { count: "exact", head: true })
          .eq("assigned_to", userId)

        counts.pestRequests = pestCount || 0
      } catch (error) {
        console.error("Error counting pest requests:", error)
      }

      try {
        const { count: meetingCount } = await adminClient
          .from("meeting_requests")
          .select("*", { count: "exact", head: true })
          .eq("assigned_to", userId)

        counts.meetingRequests = meetingCount || 0
      } catch (error) {
        console.error("Error counting meeting requests:", error)
      }
    } else if (roleName === "director") {
      // For Director: Count requests awaiting director approval
      try {
        // Count flight requests
        const { count: flightCount } = await adminClient
          .from("flight_requests")
          .select("*", { count: "exact", head: true })
          .eq("awaiting_director_approval", true)
          .is("director_approved", null)

        // Count hotel requests  
        const { count: hotelCount } = await adminClient
          .from("hotel_requests")
          .select("*", { count: "exact", head: true })
          .eq("awaiting_director_approval", true)
          .is("director_approved", null)

        // Count marketing-processed requests
        const { count: marketingProcessedCount } = await adminClient
          .from("pest_requests")
          .select("*", { count: "exact", head: true })
          .eq("awaiting_director_approval", true)
          .eq("marketing_processed_by_head", true)
          .is("director_approved", null)

        counts.directorApprovals = (flightCount || 0) + (hotelCount || 0) + (marketingProcessedCount || 0)
      } catch (error) {
        console.error("Error counting director approvals:", error)
      }

      // Count discount approval requests from regional estimates
      try {
        const { count: discountApprovalCount } = await adminClient
          .from("pest_control_estimates")
          .select("*", { count: "exact", head: true })
          .eq("status", "awaiting_director_discount_approval")
          .eq("awaiting_director_discount_approval", true)
          .is("director_discount_approved", null)

        counts.directorDiscountApprovals = discountApprovalCount || 0
      } catch (error) {
        console.error("Error counting director discount approvals:", error)
      }
    }

    // Count unread notifications
    try {
      const { count: notifCount } = await adminClient
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("is_read", false)

      counts.notifications = notifCount || 0
    } catch (error) {
      console.error("Error counting notifications:", error)
    }

    return NextResponse.json({ success: true, counts })
  } catch (error) {
    console.error("Error fetching notification counts:", error)
    return NextResponse.json({ error: "Failed to fetch counts" }, { status: 500 })
  }
}
