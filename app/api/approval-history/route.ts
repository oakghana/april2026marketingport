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
    const { searchParams } = new URL(request.url)
    const requestType = searchParams.get("type") || "all" // all, pest, meeting, card

    // Get user profile to determine role (use maybeSingle to avoid errors on missing data)
    const { data: userProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select(`
        id,
        department_id,
        location_id,
        roles(name),
        locations(type)
      `)
      .eq("id", user.id)
      .maybeSingle()

    if (profileError) {
      console.error("[Approval History] Profile query error:", profileError)
      return NextResponse.json({ 
        success: false, 
        error: "Failed to fetch profile data" 
      }, { status: 500 })
    }

    if (!userProfile) {
      console.error("[Approval History] Profile not found for user:", user.id)
      return NextResponse.json({ 
        success: false, 
        error: "User profile not found" 
      }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const locationType = (userProfile.locations as any)?.type || ""
    const isHeadOffice = locationType === "head-office"
    
    // Only allow heads and directors to view approval history
    const canViewApprovals = roleName.includes("marketing-head") || 
                           roleName.includes("hod") || 
                           roleName.includes("director")
    
    if (!canViewApprovals) {
      return NextResponse.json({ 
        success: false, 
        error: "Access denied. Only Marketing Heads, HODs, and Directors can view approval history." 
      }, { status: 403 })
    }
    
    console.log("[Approval History] User:", user.id, "Role:", roleName, "Location Type:", locationType)

    // Initialize result arrays
    let pestApprovals: any[] = []
    let meetingApprovals: any[] = []
    let cardApprovals: any[] = []

    // HOD Approval History
    if (roleName === "hod") {
      // Get department users (for department-based filtering)
      const { data: deptUsers } = await supabase
        .from("user_profiles")
        .select("id")
        .eq("department_id", userProfile.department_id)

      const deptUserIds = (deptUsers || []).map((u) => u.id)

      // Pest requests approved/rejected by this HOD
      if (requestType === "all" || requestType === "pest") {
        const { data: pestData } = await supabase
          .from("pest_requests")
          .select(`
            *,
            requested_by_user:user_profiles!pest_requests_requested_by_fkey(
              full_name,
              email,
              departments!user_profiles_department_id_fkey(name),
              locations!user_profiles_location_id_fkey(name, region)
            )
          `)
          .in("requested_by", deptUserIds)
          .not("hod_approved", "is", null)
          .order("hod_approval_date", { ascending: false })

        pestApprovals = (pestData || []).map(r => ({ ...r, type: "pest" }))
      }

      // Meeting requests approved/rejected by this HOD
      if (requestType === "all" || requestType === "meeting") {
        const { data: meetingData } = await supabase
          .from("meeting_requests")
          .select(`
            *,
            requested_by_user:user_profiles!meeting_requests_requested_by_fkey(
              full_name,
              email,
              departments!user_profiles_department_id_fkey(name),
              locations!user_profiles_location_id_fkey(name, region)
            )
          `)
          .in("requested_by", deptUserIds)
          .not("hod_approved", "is", null)
          .order("hod_approval_date", { ascending: false })

        meetingApprovals = (meetingData || []).map(r => ({ ...r, type: "meeting" }))
      }

      // Card requests approved/rejected by this HOD
      if (requestType === "all" || requestType === "card") {
        const { data: cardData } = await supabase
          .from("card_requests")
          .select(`
            *,
            requested_by_user:user_profiles!card_requests_requested_by_fkey(
              full_name,
              email,
              departments!user_profiles_department_id_fkey(name),
              locations!user_profiles_location_id_fkey(name, region)
            )
          `)
          .in("requested_by", deptUserIds)
          .not("hod_approved", "is", null)
          .order("hod_approval_date", { ascending: false })

        cardApprovals = (cardData || []).map(r => ({ ...r, type: "card" }))
      }
    }

    // Marketing Head Approval History
    if (roleName === "marketing-head" || roleName === "marketing-head-office") {
      // Show all requests they've processed (status changes, assignments, etc.)
      if (requestType === "all" || requestType === "pest") {
        const { data: pestData } = await supabase
          .from("pest_requests")
          .select(`
            *,
            requested_by_user:user_profiles!pest_requests_requested_by_fkey(
              full_name,
              email,
              departments!user_profiles_department_id_fkey(name),
              locations!user_profiles_location_id_fkey(name, region)
            )
          `)
          .not("status", "eq", "pending")
          .order("updated_at", { ascending: false })
          .limit(100)

        pestApprovals = (pestData || []).map(r => ({ ...r, type: "pest" }))
      }

      if (requestType === "all" || requestType === "meeting") {
        const { data: meetingData } = await supabase
          .from("meeting_requests")
          .select(`
            *,
            requested_by_user:user_profiles!meeting_requests_requested_by_fkey(
              full_name,
              email,
              departments!user_profiles_department_id_fkey(name),
              locations!user_profiles_location_id_fkey(name, region)
            )
          `)
          .not("status", "eq", "pending")
          .order("updated_at", { ascending: false })
          .limit(100)

        meetingApprovals = (meetingData || []).map(r => ({ ...r, type: "meeting" }))
      }

      if (requestType === "all" || requestType === "card") {
        const { data: cardData } = await supabase
          .from("card_requests")
          .select(`
            *,
            requested_by_user:user_profiles!card_requests_requested_by_fkey(
              full_name,
              email,
              departments!user_profiles_department_id_fkey(name),
              locations!user_profiles_location_id_fkey(name, region)
            )
          `)
          .not("status", "eq", "pending")
          .order("updated_at", { ascending: false })
          .limit(100)

        cardApprovals = (cardData || []).map(r => ({ ...r, type: "card" }))
      }
    }

    // Regional Marketing Approval History
    if (roleName === "regional-marketing" || roleName === "marketing-staff") {
      // Filter by location
      if (requestType === "all" || requestType === "pest") {
        const { data: pestData } = await supabase
          .from("pest_requests")
          .select(`
            *,
            requested_by_user:user_profiles!pest_requests_requested_by_fkey(
              full_name,
              email,
              departments!user_profiles_department_id_fkey(name),
              locations!user_profiles_location_id_fkey(name, region)
            )
          `)
          .eq("location_id", userProfile.location_id)
          .not("status", "eq", "pending")
          .order("updated_at", { ascending: false })
          .limit(100)

        pestApprovals = (pestData || []).map(r => ({ ...r, type: "pest" }))
      }
    }

    // Director Approval History
    if (roleName === "director") {
      if (requestType === "all" || requestType === "pest") {
        const { data: pestData } = await supabase
          .from("pest_requests")
          .select(`
            *,
            requested_by_user:user_profiles!pest_requests_requested_by_fkey(
              full_name,
              email,
              departments!user_profiles_department_id_fkey(name),
              locations!user_profiles_location_id_fkey(name, region)
            )
          `)
          .not("director_approved", "is", null)
          .order("updated_at", { ascending: false })
          .limit(100)

        pestApprovals = (pestData || []).map(r => ({ ...r, type: "pest" }))
      }
    }

    // Combine and sort all approvals
    const allApprovals = [...pestApprovals, ...meetingApprovals, ...cardApprovals]
      .sort((a, b) => {
        const dateA = new Date(a.hod_approval_date || a.updated_at || a.created_at).getTime()
        const dateB = new Date(b.hod_approval_date || b.updated_at || b.created_at).getTime()
        return dateB - dateA
      })

    return NextResponse.json({
      success: true,
      data: {
        pest: pestApprovals,
        meeting: meetingApprovals,
        card: cardApprovals,
        all: allApprovals,
      },
      meta: {
        role: roleName,
        isHeadOffice,
        totalCount: allApprovals.length,
      },
    })
  } catch (error) {
    console.error("[Approval History API] Error:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch approval history" }, { status: 500 })
  }
}
