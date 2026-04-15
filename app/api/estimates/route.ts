import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

// GET - Fetch estimates with filters
export async function GET(request: Request) {
  try {
    const sessionSupabase = await createClient()
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const noCertificate = searchParams.get("no_certificate") === "true"
    const hasJcr = searchParams.get("has_jcr") === "true"

    const supabase = getSupabaseAdminClient()

    // Get user profile with location info
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select(`
        id, 
        role_id, 
        location_id,
        roles(name),
        locations(id, name, type)
      `)
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ success: false, error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const userLocation = userProfile.locations as any
    const isMarketingHead = ["marketing-head-office", "marketing-head", "HOD"].includes(roleName)
    const isRegionalMarketing = roleName === "regional-marketing" || (roleName === "marketing-staff" && userLocation?.type !== "head-office")
    const isAdmin = ["admin", "director"].includes(roleName)

    console.log(
      "[v0] Estimates fetch - User role:",
      roleName,
      "Location:",
      userLocation?.name,
      "Type:",
      userLocation?.type,
    )

    // Build query
    let query = supabase.from("estimates_table").select(`
        id,
        estimate_number,
        client_name,
        location_name,
        location_id,
        gps_address,
        house_number,
        total_amount,
        status,
        ho_marketing_approval_status,
        jcr_number,
        prepared_by,
        created_at
      `)

    // Filter by status if provided
    if (status) {
      query = query.eq("status", status)
    }

    // Filter by JCR number presence if requested
    if (hasJcr) {
      query = query.not("jcr_number", "is", null)
      query = query.neq("jcr_number", "")
    }

    // Check if estimate already has a certificate if requested
    if (noCertificate) {
      // Get estimates that don't have certificates
      const { data: certEstimateIds } = await supabase
        .from("service_certificates")
        .select("estimate_id")
        .not("estimate_id", "is", null)

      const existingCertificateEstimateIds = certEstimateIds?.map((cert) => cert.estimate_id) || []

      if (existingCertificateEstimateIds.length > 0) {
        query = query.not("id", "in", `(${existingCertificateEstimateIds.join(",")})`)
      }
    }

    if (isRegionalMarketing && userProfile.location_id) {
      console.log("[v0] Filtering estimates for regional marketing staff at location:", userProfile.location_id)
      query = query.eq("location_id", userProfile.location_id)
    }
    // Regular staff can only see their own estimates
    else if (!isMarketingHead && !isAdmin && !isRegionalMarketing) {
      query = query.eq("prepared_by", authUser.id)
    }
    // Head office marketing and admins see all estimates

    // Execute query
    query = query.order("created_at", { ascending: false })
    const { data: estimates, error: fetchError } = await query

    if (fetchError) {
      console.error("[Estimates API] Fetch error:", fetchError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch estimates",
          details: fetchError.message,
        },
        { status: 500 },
      )
    }

    console.log(`[Estimates API] Found ${estimates?.length || 0} estimates matching filters:`, {
      status,
      noCertificate,
      hasJcr,
      roleName,
      locationId: userProfile.location_id,
      isRegionalMarketing,
      userId: authUser.id,
    })

    return NextResponse.json({
      success: true,
      data: estimates || [],
    })
  } catch (error: any) {
    console.error("[Estimates API] Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
