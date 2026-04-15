import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getSupabaseAdminClient } from "@/lib/supabase/admin-client"

/**
 * GET /api/pest-control-estimates/[id]/line-items
 * Fetch detailed line items (chemicals) from a specific estimate
 * Accessible by: Accounts staff, Marketing heads, Directors
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    // Authenticate user
    const sessionSupabase = await createClient()
    const {
      data: { user },
    } = await sessionSupabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: estimateId } = await params

    // Get user profile to check role
    const supabase = getSupabaseAdminClient()
    const { data: userProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select(`
        id,
        role_id,
        location_id,
        roles!inner(name, display_name)
      `)
      .eq("id", user.id)
      .single()

    if (profileError || !userProfile) {
      console.error("[Line Items API] Profile error:", profileError)
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""

    // Check if user has permission to view estimate line items
    const allowedRoles = [
      "accounts",
      "accounts-head-office",
      "accounts-staff",
      "marketing-head",
      "marketing-head-office",
      "director",
      "admin",
      "hod",
    ]

    const hasAccess = allowedRoles.some((role) => roleName.includes(role))

    if (!hasAccess) {
      return NextResponse.json({ error: "Unauthorized - Accounts/Marketing access required" }, { status: 403 })
    }

    // Fetch estimate with chemicals_used
    const { data: estimate, error: estimateError } = await supabase
      .from("estimates_table")
      .select(`
        id,
        estimate_number,
        jcr_number,
        chemicals_used,
        subtotal,
        discount_percentage,
        discount_amount,
        commission_percentage,
        commission_amount,
        total_amount,
        status,
        created_at,
        prepared_by,
        pest_request_id
      `)
      .eq("id", estimateId)
      .single()

    if (estimateError) {
      console.error("[Line Items API] Estimate fetch error:", estimateError)
      return NextResponse.json(
        { error: "Estimate not found or database error", details: estimateError.message },
        { status: 404 },
      )
    }

    if (!estimate) {
      return NextResponse.json({ error: "Estimate not found" }, { status: 404 })
    }

    // Parse chemicals_used (should be JSONB array)
    let lineItems: any[] = []

    if (estimate.chemicals_used) {
      try {
        // chemicals_used is already parsed by Supabase as JSON
        lineItems = Array.isArray(estimate.chemicals_used) ? estimate.chemicals_used : []
      } catch (parseError) {
        console.error("[Line Items API] Error parsing chemicals:", parseError)
        lineItems = []
      }
    }

    // Fetch pest request details if available
    let pestRequest = null
    if (estimate.pest_request_id) {
      const { data: requestData } = await supabase
        .from("pest_requests")
        .select(`
          id,
          request_number,
          client_name,
          client_email,
          location_id,
          locations(name, type)
        `)
        .eq("id", estimate.pest_request_id)
        .single()

      pestRequest = requestData
    }

    // Fetch preparer details
    let preparedBy = null
    if (estimate.prepared_by) {
      const { data: preparerData } = await supabase
        .from("user_profiles")
        .select("id, full_name, email")
        .eq("id", estimate.prepared_by)
        .single()

      preparedBy = preparerData
    }

    return NextResponse.json({
      success: true,
      estimate: {
        id: estimate.id,
        estimate_number: estimate.estimate_number,
        jcr_number: estimate.jcr_number,
        status: estimate.status,
        subtotal: estimate.subtotal,
        discount_percentage: estimate.discount_percentage,
        discount_amount: estimate.discount_amount,
        commission_percentage: estimate.commission_percentage,
        commission_amount: estimate.commission_amount,
        total_amount: estimate.total_amount,
        created_at: estimate.created_at,
        prepared_by: preparedBy,
        pest_request: pestRequest,
      },
      lineItems: lineItems,
      summary: {
        total_items: lineItems.length,
        total_value: lineItems.reduce((sum: number, item: any) => {
          const quantity = Number.parseFloat(item.quantity || 0)
          const rate = Number.parseFloat(item.rate || item.unit_cost || 0)
          return sum + quantity * rate
        }, 0),
      },
    })
  } catch (error: any) {
    console.error("[Line Items API] Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error", details: error.message }, { status: 500 })
  }
}
