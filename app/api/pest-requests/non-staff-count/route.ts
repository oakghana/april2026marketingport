import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  try {
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    // Get current user for location filtering
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    let userLocationId: string | null = null
    let isHeadOffice = false

    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, location_id, role_id, roles!user_profiles_role_id_fkey!innerroles!user_profiles_role_id_fkey!inner(name), locations!user_profiles_location_id_fkey!inner(locations!user_profiles_location_id_fkey!inner(type)")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 })
    }

    userLocationId = userProfile.location_id
    const roleName = (userProfile.roles as any)?.name || ""
    const locationType = (userProfile.locations as any)?.type || ""

    // Head office marketing roles see all locations
    const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office"].includes(roleName)
    isHeadOffice = locationType === "head-office" || isHeadOfficeMarketing || ["admin", "director", "hod"].includes(roleName)

    // Regional marketing can only see their location's requests
    const isRegionalMarketing = roleName === "marketing-regional" && !isHeadOffice

    // Count unclaimed non-staff requests
    let query = supabase
      .from("pest_requests")
      .select("id, assigned_location_id, claimed_by", { count: "exact", head: false })
      .eq("is_from_non_staff", true)
      .is("claimed_by", null) // Unclaimed requests only

    // For regional marketing, filter by their location
    if (isRegionalMarketing && userLocationId) {
      query = query.eq("assigned_location_id", userLocationId)
    }

    const { count, error } = await query

    if (error) {
      console.error("[v0] Error counting non-staff requests:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    console.log(`[v0] Non-staff request count for ${roleName} at location ${userLocationId}:`, count)

    return NextResponse.json({
      success: true,
      count: count || 0,
      isHeadOffice,
      isRegionalMarketing,
      locationId: userLocationId,
    })
  } catch (error) {
    console.error("[v0] Error in non-staff count API:", error)
    return NextResponse.json({ success: false, error: "Failed to count non-staff requests" }, { status: 500 })
  }
}
