import { getSupabaseAdminClient } from "@/lib/supabase/server"

/**
 * Get the current user's profile with role and location information
 */
export async function getUserProfile(userId: string) {
  const supabase = getSupabaseAdminClient()

  const { data: profile, error } = await supabase
    .from("user_profiles")
    .select(`
      *,
      role:roles(name, display_name)
    `)
    .eq("id", userId)
    .single()

  if (error || !profile) {
    throw new Error("User profile not found")
  }

  return profile
}

/**
 * Determine if a user should see all locations or only their own
 * Head office roles (admin, director, accounts, marketing-head, marketing-head-office, hod) see all
 * Regional roles (regional-account, marketing-regional) see only their location
 */
export function shouldFilterByLocation(roleName: string): boolean {
  const headOfficeRoles = ["admin", "director", "accounts", "marketing-head", "marketing-head-office", "hod"]
  return !headOfficeRoles.includes(roleName)
}

/**
 * Apply location-based filtering to a Supabase query based on user role
 */
export function applyLocationFilter(
  query: any,
  roleName: string,
  userLocationId: string | null,
  locationColumn: string = "location_id"
) {
  // If user should be filtered by location and has a location, apply filter
  if (shouldFilterByLocation(roleName) && userLocationId) {
    return query.eq(locationColumn, userLocationId)
  }
  
  // Otherwise return query unchanged (head office sees all)
  return query
}
