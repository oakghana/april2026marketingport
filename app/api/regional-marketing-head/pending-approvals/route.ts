import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { NextRequest, NextResponse } from "next/server"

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
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          },
        },
      }
    )

    // Get current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()
    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile to find location and role
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*, roles(name), locations(id, name, type)")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json(
        { error: "User profile not found" },
        { status: 404 }
      )
    }

    // Verify user is regional marketing head
    if (!profile.roles || profile.roles.name !== "regional-marketing-head") {
      return NextResponse.json(
        { error: "Only regional marketing heads can view approvals" },
        { status: 403 }
      )
    }

    // Get pending estimates from regional marketing staff
    const { data: estimates, error: estimatesError } = await supabase
      .from("pest_control_estimates")
      .select(
        `
        *,
        pest_request:pest_request_id(
          id,
          request_number,
          location_name,
          service_type
        ),
        chemicals:estimate_chemicals(
          id,
          chemical_name,
          quantity,
          unit,
          estimated_cost,
          cost_per_unit
        )
      `
      )
      .eq("location_id", profile.locations.id)
      .eq("requires_regional_marketing_approval", true)
      .eq("regional_marketing_approval_status", "pending")
      .order("created_at", { ascending: false })

    if (estimatesError) {
      return NextResponse.json(
        { error: estimatesError.message },
        { status: 400 }
      )
    }

    return NextResponse.json({
      approvals: estimates || [],
      userLocation: profile.locations,
    })
  } catch (error: any) {
    console.error("Error fetching pending approvals:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
