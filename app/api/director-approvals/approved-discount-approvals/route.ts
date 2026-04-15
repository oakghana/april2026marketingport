import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
            } catch {}
          },
        },
      },
    )

    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const adminClient = getSupabaseAdminClient()

    // Verify Director role
    const { data: profile } = await adminClient
      .from("user_profiles")
      .select("roles(name)")
      .eq("id", authUser.id)
      .single()

    if ((profile?.roles as any)?.name !== "director") {
      return NextResponse.json({ error: "Access denied - Director role required" }, { status: 403 })
    }

    // Fetch estimates that have been approved by director for discount
    const { data: estimates, error } = await adminClient
      .from("pest_control_estimates")
      .select(`
        id,
        jcr_number,
        pest_request_id,
        client_name,
        business_name,
        service_type,
        total_cost,
        discount_percentage,
        commission_rate,
        created_at,
        director_discount_approval_date,
        director_discount_comments,
        pest_request:pest_request_id(
          request_number,
          location_name,
          service_type
        )
      `)
      .eq("director_discount_approved", true)
      .not("director_discount_approval_date", "is", null)
      .order("director_discount_approval_date", { ascending: false })

    if (error) {
      throw error
    }

    // Add location_name from pest_request to each estimate
    const estimatesWithLocation = (estimates || []).map(estimate => ({
      ...estimate,
      location_name: (estimate.pest_request as any)?.location_name,
      service_type: (estimate.pest_request as any)?.service_type || estimate.service_type
    }))

    return NextResponse.json(estimatesWithLocation)

  } catch (error: any) {
    console.error("Error fetching director approved discount approvals:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
