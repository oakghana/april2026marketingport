import { type NextRequest, NextResponse } from "next/server"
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

    // Fetch estimates awaiting director discount approval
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
        regional_hod_estimate_comments,
        pest_request:pest_request_id(
          request_number,
          location_name,
          service_type
        )
      `)
      .eq("status", "awaiting_director_discount_approval")
      .eq("awaiting_director_discount_approval", true)
      .is("director_discount_approved", null)
      .order("created_at", { ascending: false })

    if (error) {
      throw error
    }

    const typedEstimates = (estimates || []) as Array<{
      id: string
      jcr_number: string
      pest_request_id: string
      client_name: string
      business_name: string
      service_type: string
      total_cost: number
      discount_percentage: number
      commission_rate: number
      created_at: string
      regional_hod_estimate_comments: string | null
      pest_request: Array<{
        request_number: string
        location_name: string
        service_type: string
      }>
    }>

    // Add location_name from pest_request to each estimate
    const estimatesWithLocation = typedEstimates.map((estimate) => {
      const pestReq = Array.isArray(estimate.pest_request)
        ? estimate.pest_request[0]
        : estimate.pest_request
      return {
        ...estimate,
        location_name: pestReq?.location_name,
        service_type: pestReq?.service_type || estimate.service_type,
      }
    })

    return NextResponse.json(estimatesWithLocation)
  } catch (error: any) {
    console.error("Error fetching director pending discount approvals:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}
