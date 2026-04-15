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

    // Verify HOD role and get location
    const { data: profile } = await adminClient
      .from("user_profiles")
      .select("roles(name), location_id")
      .eq("id", authUser.id)
      .single()

    if ((profile?.roles as any)?.name !== "hod") {
      return NextResponse.json({ error: "Access denied - HOD role required" }, { status: 403 })
    }

    const userLocationId = profile?.location_id

    // Fetch pest requests that:
    // 1. Have been assigned a team member by regional marketing
    // 2. Are awaiting regional HOD approval  
    // 3. Are in the same location as the HOD
    const { data: requests, error } = await adminClient
      .from("pest_requests")
      .select(`
        id,
        service_type,
        business_name,
        location,
        created_at,
        total_estimate,
        assigned_team_member,
        regional_processed_by,
        team_member_profile:assigned_team_member(
          first_name,
          last_name
        ),
        regional_processed_by_profile:regional_processed_by(
          first_name,
          last_name
        )
      `)
      .eq("awaiting_regional_hod_approval", true)
      .eq("status", "team-assigned")
      .eq("location_id", userLocationId)
      .is("regional_hod_approved", null)
      .order("created_at", { ascending: false })

    if (error) {
      throw error
    }

    return NextResponse.json(requests || [])

  } catch (error: any) {
    console.error("Error fetching regional HOD pending approvals:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
