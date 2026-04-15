import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

const MARKETING_ROLES = [
  "marketing-head",
  "marketing-head-office",
  "marketing-staff-ho",
  "marketing-regional",
  "marketing-staff",
]

const getRoleName = (roles: any): string => {
  if (!roles) {
    return ""
  }
  if (Array.isArray(roles)) {
    return roles[0]?.name ?? ""
  }
  if (typeof roles === "object") {
    return roles.name ?? ""
  }
  return typeof roles === "string" ? roles : ""
}

const getLocationInfo = (locations: any) => {
  if (Array.isArray(locations)) {
    return locations[0] || null
  }
  return locations || null
}

/**
 * GET /api/head-office-marketing/team-members
 * Fetch head office marketing team members for assignment
 * - Only returns users from locations where type = 'head-office'
 * - Accessible by head office marketing roles only
 * - Returns formatted data for dropdown usage
 * 
 * Query Params:
 * - search: Search by name or email (case-insensitive)
 * - limit: Max results per page (default 50)
 * - offset: Results offset for pagination (default 0)
 */
export async function GET(request: NextRequest) {
  try {
    const sessionClient = await createClient()
    const adminSupabase = getSupabaseAdminClient()

    // Get current user
    const {
      data: { user },
    } = await sessionClient.auth.getUser()

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url)
    const searchQuery = searchParams.get("search")?.trim()
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100)
    const offset = Math.max(parseInt(searchParams.get("offset") || "0"), 0)

    // Get user's profile with role and location
    const { data: profile, error: profileError } = await adminSupabase
      .from("user_profiles")
      .select(`
        id, 
        user_id, 
        role_id, 
        location_id, 
        roles(name), 
        locations(type, name)
      `)
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      console.error("[HO Team Members] Profile fetch error:", profileError)
      return NextResponse.json(
        { success: false, error: "User profile not found" },
        { status: 404 }
      )
    }

    const roleName = getRoleName(profile.roles)
    const userLocation = getLocationInfo(profile.locations)
    const userLocationType = userLocation?.type || ""

    // Only head office marketing roles can access this endpoint
    if (!["marketing-head", "marketing-head-office"].includes(roleName) || userLocationType !== "head-office") {
      return NextResponse.json(
        { success: false, error: "Access restricted to head office marketing team" },
        { status: 403 }
      )
    }

    // Get role IDs first for performance
    const { data: roles } = await adminSupabase
      .from("roles")
      .select("id, name")
      .in("name", MARKETING_ROLES)

    if (!roles || roles.length === 0) {
      return NextResponse.json({
        success: true,
        data: [],
        count: 0,
        total: 0,
      })
    }

    // Build query to get head office users only
    let countQuery = adminSupabase
      .from("user_profiles")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true)
      .neq("id", user.id)

    let query = adminSupabase
      .from("user_profiles")
      .select(`
        id,
        full_name,
        email,
        role_id,
        roles(name, display_name),
        location_id,
        locations!inner(name, type)
      `)
      .eq("is_active", true)
      .eq("locations.type", "head-office")  // Only head office users
      .neq("id", user.id)

    const roleIdsByName = new Map(roles.map((r) => [r.name, r.id]))
    const headOfficeAssignable = [
      "marketing-head-office",  // Primary target for assignments
      "marketing-staff-ho",     // Head office marketing staff
      "marketing-staff",        // Marketing staff at head office
    ]
      .map((name) => roleIdsByName.get(name))
      .filter(Boolean)

    // Apply role filtering - only assignable marketing roles at head office
    if (headOfficeAssignable.length > 0) {
      query = query.in("role_id", headOfficeAssignable as string[])
      countQuery = countQuery
        .in("role_id", headOfficeAssignable as string[])
        .eq("locations.type", "head-office") // Also filter count query
    }

    // Apply search filter if provided
    if (searchQuery && searchQuery.length > 0) {
      const searchFilter = `full_name.ilike.%${searchQuery}%,email.ilike.%${searchQuery}%`
      query = query.or(searchFilter)
      countQuery = countQuery.or(searchFilter)
    }

    // Get total count
    const { count: totalCount, error: countError } = await countQuery

    if (countError) {
      console.error("[HO Team Members] Count error:", countError)
    }

    // Apply pagination and fetch results
    const { data: teamMembers, error: teamError } = await query
      .order("full_name", { ascending: true })
      .range(offset, offset + limit - 1)

    if (teamError) {
      console.error("[HO Team Members] Fetch error:", teamError)
      return NextResponse.json(
        { success: false, error: "Failed to fetch head office team members" },
        { status: 500 }
      )
    }

    // Transform data for dropdown and assignment interface
    const formattedMembers = (teamMembers || []).map((member: any) => ({
      id: member.id,           // profile_id for assignment
      user_id: member.user_id || member.id,
      full_name: member.full_name || member.email || "Unnamed",
      email: member.email,
      role: getRoleName(member.roles),
      role_display_name: (Array.isArray(member.roles) ? member.roles[0]?.display_name : member.roles?.display_name) || null,
      location: getLocationInfo(member.locations)?.name || null,
      location_type: getLocationInfo(member.locations)?.type || null,
      current_workload: 0, // This could be calculated from active assignments if needed
    }))

    console.log(`[HO Team Members] Retrieved ${formattedMembers.length} head office team members for assignment`)

    return NextResponse.json({
      success: true,
      data: formattedMembers,
      count: formattedMembers.length,
      total: totalCount || 0,
      limit,
      offset,
      hasMore: (totalCount || 0) > offset + limit,
    })
  } catch (error) {
    console.error("[HO Team Members] Unexpected error:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}
