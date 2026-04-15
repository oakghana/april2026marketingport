import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")
    const userRole = searchParams.get("userRole")

    if (!userId || !userRole) {
      return NextResponse.json({ success: false, error: "Missing user credentials" }, { status: 400 })
    }

    const supabase = getSupabaseAdminClient()

    // Get user profile basics
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("id, role_id, location_id")
      .eq("id", userId)
      .maybeSingle()

    if (profileError) {
      console.error("Profile fetch error:", profileError)
      return NextResponse.json({ success: false, error: "Profile fetch failed: " + profileError.message }, { status: 500 })
    }

    if (!profile) {
      console.error("Profile not found for user:", userId)
      return NextResponse.json({ success: false, error: "Profile not found" }, { status: 404 })
    }

    // Load related role/location data without FK joins to avoid schema mismatches
    const [roleResult, locationResult] = await Promise.all([
      profile.role_id
        ? supabase.from("roles").select("name, display_name").eq("id", profile.role_id).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      profile.location_id
        ? supabase.from("locations").select("name, type").eq("id", profile.location_id).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ])

    const roleRecord = roleResult?.data || null
    const locationRecord = locationResult?.data || null

    const roleName = (roleRecord as any)?.name || userRole || ""
    const normalizedRole = roleName.toLowerCase()
    const rawLocationType = ((locationRecord as any)?.type || "").toLowerCase()
    const normalizedLocationType = rawLocationType.replace(/\s+/g, "-")
    
    console.log("[Estimate Approvals] User:", userId, "Role:", roleName, "Location:", normalizedLocationType)

    // Check if user is head office marketing (can view all estimates)
    const isHeadOfficeMarketing = normalizedLocationType.includes("head-office") && normalizedRole.includes("marketing")

    // Check if user has approval permissions (director or head office marketing head)
    const canApprove = normalizedRole.includes("director") || normalizedRole === "marketing-head"
    const canView = canApprove || isHeadOfficeMarketing

    if (!canView) {
      return NextResponse.json({ 
        success: false, 
        error: `Access denied. Only Directors or Head Office Marketing can view this page.` 
      }, { status: 403 })
    }

    // Build query based on user role and location
    let query = supabase
      .from("estimates_table")
      .select(`
        id,
        estimate_number,
        jcr_number,
        client_name,
        discount_percentage,
        commission_percentage,
        total_amount,
        status,
        created_at,
        ho_marketing_requires_approval,
        ho_marketing_approval_status,
        prepared_by,
        location_id
      `)

    // Only show estimates currently in an approval workflow or already processed
    const statusesToInclude = [
      "pending_approval",
      "awaiting_regional_hod_estimate_approval",
      "approved",
      "rejected"
    ]
    query = query.in("status", statusesToInclude)

    // Head office marketing reviews only submissions that require their approval
    if (isHeadOfficeMarketing) {
      query = query.eq("ho_marketing_requires_approval", true)
    }
    
    // Order by created date, pending first
    query = query.order("status", { ascending: false }).order("created_at", { ascending: false })

    const { data: estimates, error: estimatesError } = await query

    if (estimatesError) {
      console.error("Database error:", estimatesError)
      return NextResponse.json({ success: false, error: "Database error: " + estimatesError.message }, { status: 500 })
    }

    if (!estimates || estimates.length === 0) {
      return NextResponse.json({ 
        success: true, 
        data: [],
        user_role: roleName,
        user_location: locationRecord?.name,
        can_approve: canApprove,
        view_only: !canApprove
      })
    }

    // Fetch related data separately to avoid FK issues
    const userIds = [...new Set(estimates.map(e => e.prepared_by).filter(Boolean))]
    const locationIds = [...new Set(estimates.map(e => e.location_id).filter(Boolean))]

    const [usersResult, locationsResult] = await Promise.all([
      userIds.length > 0 
        ? supabase.from("user_profiles").select("id, full_name").in("id", userIds)
        : Promise.resolve({ data: [] }),
      locationIds.length > 0
        ? supabase.from("locations").select("id, name, type").in("id", locationIds)
        : Promise.resolve({ data: [] })
    ])

    const usersMap = new Map((usersResult.data || []).map(u => [u.id, u]))
    const locationsMap = new Map((locationsResult.data || []).map(l => [l.id, l]))

    // Format the data for the frontend
    const formattedEstimates = estimates.map(estimate => {
      const preparedByUser = usersMap.get(estimate.prepared_by)
      const location = locationsMap.get(estimate.location_id)
      
      return {
        id: estimate.id,
        estimate_number: estimate.estimate_number,
        jcr_number: estimate.jcr_number,
        client_name: estimate.client_name,
        discount_percentage: estimate.discount_percentage || 0,
        commission_rate: estimate.commission_percentage || 0,
        total_amount: estimate.total_amount,
        status: estimate.status,
        created_at: estimate.created_at,
        created_by_name: preparedByUser?.full_name || "Unknown",
        location_name: location?.name || "Unknown",
        approval_required_by: estimate.ho_marketing_requires_approval
          ? "Head Office Marketing Head"
          : estimate.status === "awaiting_regional_hod_estimate_approval"
            ? "Regional HOD"
            : "",
        ho_marketing_approval_status: estimate.ho_marketing_approval_status || "pending",
        pest_request: null
      }
    })

    // Handle location array
    const userLocation = locationRecord

    return NextResponse.json({ 
      success: true, 
      data: formattedEstimates,
      user_role: roleName,
      user_location: userLocation?.name,
      can_approve: canApprove,
      view_only: !canApprove
    })

  } catch (error) {
    console.error("Error fetching estimates for approval:", error)
    return NextResponse.json({ 
      success: false, 
      error: "Internal server error" 
    }, { status: 500 })
  }
}
