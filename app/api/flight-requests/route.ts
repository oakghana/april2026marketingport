import { type NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    // Get current user for location filtering
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    let query = supabase
      .from("flight_requests")
      .select(
        `
        *,
        requester:user_profiles!flight_requests_requested_by_fkey(
          full_name,
          email,
          location_id
        )
      `,
      )
      .order("created_at", { ascending: false })

    // Apply location filter for regional marketing users
    if (authUser) {
      const { data: userProfile } = await supabase
        .from("user_profiles")
        .select("id, location_id, roles(name)")
        .eq("id", authUser.id)
        .single()

      // Get location type separately
      let locationType = ""
      if (userProfile?.location_id) {
        const { data: locationData } = await supabase
          .from("locations")
          .select("type")
          .eq("id", userProfile.location_id)
          .single()
        locationType = locationData?.type || ""
      }

      if (userProfile) {
        const roleName = (userProfile.roles as any)?.name || ""
        const userLocationId = userProfile.location_id

        // Head office marketing roles see all locations
        const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office"].includes(roleName)
        const isHeadOffice = locationType === "head-office" || isHeadOfficeMarketing || ["admin", "director", "hod"].includes(roleName)
        
        // Only regional marketing users are filtered by location
        const isRegionalMarketing = roleName === "marketing-regional" && !isHeadOffice

        // Regional marketing can only see requests from their location
        if (isRegionalMarketing && userLocationId) {
          // Filter via the requester's location
          query = query.eq("requester.location_id", userLocationId)
        }
      }
    }

    const { data: flights, error } = await query

    if (error) {
      console.error("[v0] Error fetching flight requests:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data: flights || [] })
  } catch (error) {
    console.error("[v0] Error in flight-requests API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const body = await request.json()

    const { data, error } = await supabase.from("flight_requests").insert([body]).select().single()

    if (error) {
      console.error("[v0] Error creating flight request:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data })
  } catch (error) {
    console.error("[v0] Error in flight-requests POST:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
