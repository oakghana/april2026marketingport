import { NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET() {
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
            } catch {
              // Ignore server component errors
            }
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

    // Get user profile
    const { data: profile } = await adminClient
      .from("user_profiles")
      .select(`
        id,
        role_id,
        location_id,
        roles(name),
        locations(name)
      `)
      .eq("id", authUser.id)
      .single()

    const userRole = (profile?.roles as any)?.name
    const userLocationId = profile?.location_id

    const approvals: any[] = []

    // Get approved requests based on role
    let query = adminClient
      .from("pest_requests")
      .select(`
        id,
        request_number,
        description,
        status,
        marketing_approved,
        marketing_approval_date,
        marketing_approved_by,
        created_at,
        requester:user_profiles!pest_requests_requested_by_fkey(
          full_name,
          location_id,
          locations(name)
        )
      `)
      .eq("marketing_approved", true)
      .order("marketing_approval_date", { ascending: false })

    // Filter by location for regional marketing
    if (userRole === "regional-marketing") {
      query = query.eq("requester.location_id", userLocationId)
    }

    const { data: approvedRequests } = await query

    if (approvedRequests) {
      approvals.push(
        ...approvedRequests.map((req) => ({
          id: req.id,
          request_number: req.request_number,
          type: "pest",
          title: "Pest Control Request",
          description: req.description,
          requester_name: (req.requester as any)?.full_name,
          location: (req.requester as any)?.locations?.name,
          status: req.status,
          approved_date: req.marketing_approval_date,
          approved_by: req.marketing_approved_by,
          created_at: req.created_at
        }))
      )
    }

    return NextResponse.json({ 
      success: true, 
      approvals,
      user_role: userRole
    })

  } catch (error: any) {
    console.error("Error fetching approved requests:", error)
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch approved requests" },
      { status: 500 }
    )
  }
}
