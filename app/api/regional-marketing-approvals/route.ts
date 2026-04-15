import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")
    const userRole = searchParams.get("userRole")
    const userLocationId = searchParams.get("userLocationId")

    if (!userId || !userRole || !userLocationId) {
      return NextResponse.json(
        { success: false, error: "Missing user credentials" },
        { status: 400 }
      )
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
      return NextResponse.json(
        { success: false, error: "Profile fetch failed: " + profileError.message },
        { status: 500 }
      )
    }

    if (!profile) {
      console.error("Profile not found for user:", userId)
      return NextResponse.json({ success: false, error: "Profile not found" }, { status: 404 })
    }

    // Load related role/location data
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

    console.log(
      "[Regional Marketing Approvals] User:",
      userId,
      "Role:",
      roleName,
      "Location:",
      normalizedLocationType
    )

    // Check if user is regional marketing head for this location
    const isRegionalMarketingHead =
      normalizedRole.includes("regional-marketing-head") ||
      (normalizedRole.includes("marketing") && normalizedRole.includes("head"))

    // Regional marketing head can only approve estimates from their location
    if (!isRegionalMarketingHead) {
      return NextResponse.json(
        {
          success: false,
          error: `Access denied. Only Regional Marketing Heads can view this page.`,
        },
        { status: 403 }
      )
    }

    // Build query to get all pending estimates requiring approval for this location
    let query = supabase
      .from("pest_control_estimates")
      .select(`
        id,
        estimate_number,
        jcr_number,
        client_name,
        discount_rate,
        commission_rate,
        total_amount,
        status,
        created_at,
        location_id,
        created_by,
        requires_regional_marketing_approval,
        regional_marketing_approval_status
      `)

    // Filter for estimates from this regional marketing head's location
    query = query.eq("location_id", userLocationId)

    // Only show estimates that need approval
    query = query.eq("requires_regional_marketing_approval", true)
    query = query.eq("regional_marketing_approval_status", "pending")

    // Order by created date, newest first
    query = query.order("created_at", { ascending: false })

    const { data: estimates, error: estimatesError } = await query

    if (estimatesError) {
      console.error("Database error:", estimatesError)
      return NextResponse.json(
        { success: false, error: "Database error: " + estimatesError.message },
        { status: 500 }
      )
    }

    if (!estimates || estimates.length === 0) {
      return NextResponse.json({
        success: true,
        data: [],
        user_role: roleName,
        user_location: locationRecord?.name,
        location_id: userLocationId,
      })
    }

    // Fetch related user data
    const userIds = [...new Set(estimates.map((e) => e.created_by).filter(Boolean))]

    const usersResult = await (userIds.length > 0
      ? supabase.from("user_profiles").select("id, full_name").in("id", userIds)
      : Promise.resolve({ data: [] }))

    const usersMap = new Map((usersResult.data || []).map((u: any) => [u.id, u]))

    // Format the data for the frontend
    const formattedEstimates = estimates.map((estimate: any) => {
      const createdByUser = usersMap.get(estimate.created_by)

      return {
        id: estimate.id,
        estimate_number: estimate.estimate_number,
        jcr_number: estimate.jcr_number,
        client_name: estimate.client_name,
        discount_rate: estimate.discount_rate || 0,
        commission_rate: estimate.commission_rate || 0,
        total_amount: estimate.total_amount,
        status: estimate.status,
        created_at: estimate.created_at,
        created_by_name: createdByUser?.full_name || "Unknown",
        location_id: estimate.location_id,
        approval_required_by: "Regional Marketing Head",
        regional_marketing_approval_status: estimate.regional_marketing_approval_status || "pending",
      }
    })

    return NextResponse.json({
      success: true,
      data: formattedEstimates,
      user_role: roleName,
      user_location: locationRecord?.name,
      location_id: userLocationId,
    })
  } catch (error) {
    console.error("Error fetching estimates for regional marketing head approval:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    )
  }
}
