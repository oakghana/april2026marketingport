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
 * GET /api/marketing/team-members
 * Fetch marketing team members for assignment
 * - Marketing heads see all marketing team members
 * - Regional marketing sees only their location's team
 * OPTIMIZED: Uses role_id filtering for better performance
 * 
 * Query Params:
 * - location_id: Filter by specific location
 * - search: Search by name or email (case-insensitive)
 * - limit: Max results per page (default 50)
 * - offset: Results offset for pagination (default 0)
 * - includeAllLocations: If true, head office can see all locations explicitly (default behavior)
 * - head_office_only: If true, filter to only users at head office locations (type='head-office')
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
    const locationIdParam = searchParams.get("location_id")
    const searchQuery = searchParams.get("search")?.trim()
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100)
    const offset = Math.max(parseInt(searchParams.get("offset") || "0"), 0)
    const headOfficeOnly = searchParams.get("head_office_only") === "true"

    // Get user's profile with role
    const { data: profile, error: profileError } = await adminSupabase
      .from("user_profiles")
      .select("id, role_id, location_id, roles(name), locations!user_profiles_location_id_fkey(type)")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      console.error("[Team Members] Profile fetch error:", profileError)
      return NextResponse.json(
        { success: false, error: "User profile not found" },
        { status: 404 }
      )
    }

    const roleName = getRoleName(profile.roles)

    // Only marketing roles can fetch team members
    if (!MARKETING_ROLES.includes(roleName)) {
      return NextResponse.json(
        { success: false, error: "Only marketing roles can view team members" },
        { status: 403 }
      )
    }

    // Get role IDs first (this is cached and very fast)
    const { data: roles } = await adminSupabase
      .from("roles")
      .select("id, name")
      .in("name", MARKETING_ROLES)

    if (!roles || roles.length === 0) {
      return NextResponse.json({
        success: true,
        data: [],
        count: 0,
      })
    }

    // Build optimized query using role_id (indexed)
    // First, get total count for pagination (without limit/offset)
    let countQuery = adminSupabase
      .from("user_profiles")
      .select("id, locations!user_profiles_location_id_fkey(type)", { count: "exact", head: true })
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
        locations!user_profiles_location_id_fkey(name, type)
      `)
      .eq("is_active", true)
      .neq("id", user.id)

    // If head office only filter is requested, filter by location type
    if (headOfficeOnly) {
      query = query.eq("locations.type", "head-office")
      countQuery = countQuery.eq("locations.type", "head-office")
    }

    const roleIdsByName = new Map(roles.map((r) => [r.name, r.id]))
    const headOfficeAssignable = [
      "marketing-head",
      "marketing-head-office",
      "marketing-staff-ho",
      "marketing-regional",
      "marketing-staff",
    ]
      .map((name) => roleIdsByName.get(name))
      .filter(Boolean)

    const regionalAssignable = ["marketing-regional", "marketing-staff"]
      .map((name) => roleIdsByName.get(name))
      .filter(Boolean)

    // Apply role filtering based on user role
    console.log("[Team Members] Current user role:", roleName)
    console.log("[Team Members] Head office only filter:", headOfficeOnly)
    console.log("[Team Members] Available role IDs:", { headOfficeAssignable, regionalAssignable })
    
    if (["marketing-head", "marketing-head-office"].includes(roleName)) {
      if (headOfficeAssignable.length > 0) {
        query = query.in("role_id", headOfficeAssignable as string[])
        countQuery = countQuery.in("role_id", headOfficeAssignable as string[])
        console.log("[Team Members] Applying head office role filter")
      }
    } else if (["marketing-regional", "marketing-staff"].includes(roleName)) {
      if (regionalAssignable.length > 0) {
        query = query
          .eq("location_id", profile.location_id)
          .in("role_id", regionalAssignable as string[])
        countQuery = countQuery
          .eq("location_id", profile.location_id)
          .in("role_id", regionalAssignable as string[])
        console.log("[Team Members] Applying regional role filter for location:", profile.location_id)
      }
    }

    // If location_id is specified, filter by that location
    if (locationIdParam) {
      const locationId = parseInt(locationIdParam)
      if (!isNaN(locationId)) {
        query = query.eq("location_id", locationId)
        countQuery = countQuery.eq("location_id", locationId)
      }
    }

    // Apply search filter if provided
    if (searchQuery && searchQuery.length > 0) {
      // Use ilike for case-insensitive pattern matching on full_name and email
      query = query.or(`full_name.ilike.%${searchQuery}%,email.ilike.%${searchQuery}%`)
      countQuery = countQuery.or(`full_name.ilike.%${searchQuery}%,email.ilike.%${searchQuery}%`)
    }

    // Get total count
    const { count: totalCount, error: countError } = await countQuery

    if (countError) {
      console.error("[Team Members] Count error:", countError)
    }

    // Apply pagination and fetch results
    const { data: teamMembers, error: teamError } = await query
      .order("full_name", { ascending: true })
      .range(offset, offset + limit - 1)

    if (teamError) {
      console.error("[Team Members] Fetch error:", teamError)
      return NextResponse.json(
        { success: false, error: "Failed to fetch team members" },
        { status: 500 }
      )
    }

    // Transform data for dropdown
    const formattedMembers = (teamMembers || []).map((member: any) => ({
      profile_id: member.id,
      user_id: member.id,
      user_name: member.full_name || member.email || "Unnamed",
      email: member.email,
      role: getRoleName(member.roles),
      role_display_name: (Array.isArray(member.roles) ? member.roles[0]?.display_name : member.roles?.display_name) || null,
      location: getLocationInfo(member.locations)?.name || null,
      location_type: getLocationInfo(member.locations)?.type || null,
    }))

    console.log("[Team Members] Returning", formattedMembers.length, "members out of", totalCount, "total")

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
    console.error("[Team Members] Unexpected error:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}
