import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

/**
 * GET /api/user/profile-quick
 * Optimized endpoint for quick profile loading with role and location
 * Uses indexed queries for fast performance
 */
export async function GET() {
  try {
    const sessionSupabase = await createClient()
    const {
      data: { user },
    } = await sessionSupabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      )
    }

    const supabase = getSupabaseAdminClient()

    // Optimized query using only indexed columns
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select(`
        id,
        full_name,
        email,
        role_id,
        location_id,
        department_id,
        is_active,
        roles!user_profiles_role_id_fkey!innerroles!user_profiles_role_id_fkey!inner(
          id,
          name,
          display_name
        ),
        locations!user_profiles_location_id_fkey!inner(locations!user_profiles_location_id_fkey!inner(
          id,
          name,
          type,
          region
        )
      `)
      .eq("id", user.id)
      .eq("is_active", true)
      .single()

    if (profileError || !profile) {
      console.error("[Quick Profile] Error:", profileError)
      return NextResponse.json(
        {
          success: false,
          error: "User profile not found or incomplete. Please ensure your profile has a role and location assigned.",
        },
        { status: 404 }
      )
    }

    // Transform for consistent format
    const roleName = (Array.isArray(profile.roles) ? profile.roles[0]?.name : (profile.roles as any)?.name) || ""
    const roleDisplayName = (Array.isArray(profile.roles) ? profile.roles[0]?.display_name : (profile.roles as any)?.display_name) || roleName
    const locationType = (Array.isArray(profile.locations) ? profile.locations[0]?.type : (profile.locations as any)?.type) || ""
    const locationName = (Array.isArray(profile.locations) ? profile.locations[0]?.name : (profile.locations as any)?.name) || ""
    const locationRegion = (Array.isArray(profile.locations) ? profile.locations[0]?.region : (profile.locations as any)?.region) || ""

    return NextResponse.json({
      success: true,
      data: {
        id: profile.id,
        full_name: profile.full_name,
        email: profile.email,
        role_id: profile.role_id,
        role_name: roleName,
        role_display_name: roleDisplayName,
        location_id: profile.location_id,
        location_name: locationName,
        location_type: locationType,
        location_region: locationRegion,
        department_id: profile.department_id,
        is_active: profile.is_active,
      },
    })
  } catch (error) {
    console.error("[Quick Profile] Unexpected error:", error)
    return NextResponse.json(
      { success: false, error: "Failed to fetch profile" },
      { status: 500 }
    )
  }
}
