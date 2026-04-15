import { NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    // Get current user for authorization
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile with role and location
    const { data: userProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("id, location_id, role_id, roles!user_profiles_role_id_fkey!inner(name), locations!user_profiles_location_id_fkey!inner(type, name)")
      .eq("id", authUser.id)
      .single()

    if (profileError || !userProfile) {
      console.error("[v0] Profile error:", profileError)
      return NextResponse.json({ 
        success: false, 
        error: "User profile not found or incomplete. Please ensure your profile has a role and location assigned." 
      }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const locationType = ((userProfile.locations as any)?.type || "").toLowerCase()
    const locationName = ((userProfile.locations as any)?.name || "").toLowerCase()
    const userLocationId = userProfile.location_id

    // Check if user has permission to view pending estimates
    const isHeadOfficeAccounts = [
      "accounts",
      "accounts-head-office",
      "accounts-staff",
      "admin",
      "director"
    ].includes(roleName) || locationType.includes("head-office") || locationType.includes("head office") || locationName.includes("head office")
    
    const isRegionalAccounts = roleName === "regional-accounts" || (roleName === "accounts" && !isHeadOfficeAccounts)

    if (!isHeadOfficeAccounts && !isRegionalAccounts) {
      return NextResponse.json(
        { success: false, error: "Access denied. Only Accounts team can view pending estimates for invoice generation." },
        { status: 403 }
      )
    }

    // Base query for estimates ready for invoice generation
    let query = supabase
      .from("estimates_table")
      .select(`
        id,
        estimate_number,
        jcr_number,
        total_amount,
        discount_percentage,
        commission_percentage,
        target_accounts_type,
        ready_for_accounts,
        invoice_generated,
        created_at,
        pest_request_id,
        location_id,
        client_id
      `)
      .eq("ready_for_accounts", true)
      .eq("invoice_generated", false)
      .not("jcr_number", "is", null)

    // Apply location and role-based filtering
    if (isRegionalAccounts && !isHeadOfficeAccounts) {
      // Regional accounts can only see estimates assigned to regional accounts
      query = query.eq("target_accounts_type", "regional-accounts")
      // Note: we will apply per-location filtering after fetching, to avoid PostgREST embedded-join ambiguity
    } else if (isHeadOfficeAccounts) {
      // Head office accounts should see head office estimates by default
      const searchParams = request.nextUrl.searchParams
      const accountsType = searchParams.get("accounts_type")
      
      if (accountsType === "regional") {
        query = query.eq("target_accounts_type", "regional-accounts")
      } else {
        // Default: show head office estimates
        query = query.eq("target_accounts_type", "head-office-accounts")
      }
    }

  const { data: estimates, error } = await query.order("created_at", { ascending: false })

    if (error) {
      console.error("[v0] Error fetching pending estimates:", error)
      return NextResponse.json({ 
        success: false, 
        error: error.message,
        hint: "Please ensure database schema is up to date. Run FIX_ESTIMATE_SCHEMA_ERRORS.sql if needed."
      }, { status: 500 })
    }

    console.log(`[v0] Fetched ${estimates?.length || 0} pending estimates for ${roleName} at ${locationName} (HeadOffice: ${isHeadOfficeAccounts})`)

    // Fetch related pest request and location data
  const enhancedEstimates = await Promise.all((estimates || []).map(async (estimate) => {
      // Get pest request details
      const { data: pestRequest } = await supabase
        .from("pest_requests")
        .select("id, client_id, custom_client_name, custom_client_phone, requester_email, requested_by, is_from_non_staff, location_id")
        .eq("id", estimate.pest_request_id)
        .single()
      
      // Get client data if client_id exists (either from estimate or pest request)
      const clientId = estimate.client_id || pestRequest?.client_id
      let clientData = null
      if (clientId) {
        const { data: client } = await supabase
          .from("clients")
          .select("id, name, email, phone")
          .eq("id", clientId)
          .single()
        clientData = client
      }
      
      // Get requester data for staff requests
      let requesterData = null
      if (pestRequest?.requested_by) {
        const { data: requester } = await supabase
          .from("user_profiles")
          .select("id, full_name, email, phone")
          .eq("id", pestRequest.requested_by)
          .single()
        requesterData = requester
      }
      
      // Determine display client name and details
      let displayClientName = "Unknown Client"
      let displayClientEmail = ""
      let displayClientPhone = ""
      
      if (clientData) {
        // Client from clients table
        displayClientName = clientData.name
        displayClientEmail = clientData.email || ""
        displayClientPhone = clientData.phone || ""
      } else if (pestRequest?.custom_client_name) {
        // Non-staff request captured directly on pest request
        displayClientName = pestRequest.custom_client_name
        displayClientEmail = pestRequest.requester_email || ""
        displayClientPhone = pestRequest.custom_client_phone || ""
      } else if (requesterData && !pestRequest?.is_from_non_staff) {
        // Staff request - use requester name
        displayClientName = `${requesterData.full_name} (Staff Request)`
        displayClientEmail = requesterData.email || ""
        displayClientPhone = requesterData.phone || ""
      }

      // Get location details
      const { data: location } = await supabase
        .from("locations")
        .select("name, type, region")
        .eq("id", estimate.location_id || pestRequest?.location_id)
        .single()

      return {
        ...estimate,
        client_name: displayClientName,
        client_email: displayClientEmail,
        client_phone: displayClientPhone,
        business_name: displayClientName, // Use same as client_name for business
        request_number: pestRequest?.id || "",
        location_name: location?.name || "Unknown Location",
        location_type: location?.type || "",
        location_region: location?.region || "",
        // expose request location id for downstream filtering
        request_location_id: pestRequest?.location_id || null,
        discount_amount: (estimate.total_amount * (estimate.discount_percentage || 0)) / 100,
        commission_amount: (estimate.total_amount * (estimate.commission_percentage || 0)) / 100,
        net_amount: estimate.total_amount - ((estimate.total_amount * (estimate.discount_percentage || 0)) / 100) + ((estimate.total_amount * (estimate.commission_percentage || 0)) / 100)
      }
    }))

    // Apply regional per-location filter post-fetch to avoid embedded join filtering
    const filtered = (isRegionalAccounts && !isHeadOfficeAccounts && userLocationId)
      ? enhancedEstimates.filter(e => (e.request_location_id || e.location_id) === userLocationId)
      : enhancedEstimates

    return NextResponse.json({
      success: true,
      data: filtered,
      summary: {
        total_estimates: filtered.length,
        total_amount: filtered.reduce((sum, est) => sum + (est.total_amount || 0), 0),
        head_office_estimates: filtered.filter(est => est.target_accounts_type === "head-office-accounts").length,
        regional_estimates: filtered.filter(est => est.target_accounts_type === "regional-accounts").length,
      },
      userRole: roleName,
      userLocation: userLocationId
    })
  } catch (error: any) {
    console.error("[v0] Error in pending estimates API:", error)
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
