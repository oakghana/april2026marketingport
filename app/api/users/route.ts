import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const roleFilter = searchParams.get("role")
    const locationId = searchParams.get("location_id")

    // If role filter with comma-separated list, fetch by specific roles
    if (roleFilter && roleFilter.includes(",")) {
      const roleNames = roleFilter.split(",").map(r => r.trim())
      
      const { data: targetRoles } = await supabase
        .from("roles")
        .select("id, name")
        .in("name", roleNames)

      if (!targetRoles || targetRoles.length === 0) {
        return NextResponse.json({ 
          success: true,
          users: [],
          data: []
        })
      }

      const roleIds = targetRoles.map(r => r.id)

      let query = supabase
        .from("user_profiles")
        .select(`
          id,
          full_name,
          email,
          role_id,
          is_active,
          roles!user_profiles_role_id_fkey!inner(name, display_name),
          locations!user_profiles_location_id_fkey(name, region)
        `)
        .in("role_id", roleIds)
        .eq("is_active", true)

      if (locationId) {
        query = query.eq("location_id", locationId)
      }

      const { data: users, error } = await query.order("full_name", { ascending: true })

      if (error) throw error

      const formattedUsers = users?.map(user => {
        const location = Array.isArray(user.locations) ? user.locations[0] : user.locations
        const roles = Array.isArray(user.roles) ? user.roles[0] : user.roles
        
        return {
          ...user,
          locations: location,
          roles: roles,
          role_name: roles?.name
        }
      })

      return NextResponse.json({ 
        success: true,
        users: formattedUsers || [],
        data: formattedUsers || []
      })
    }

    // If marketing filter requested, use optimized query
    if (roleFilter === "marketing") {
      // First get role IDs for marketing roles (cached in memory, very fast)
      const { data: marketingRoles } = await supabase
        .from("roles")
        .select("id, name")
        .in("name", ["marketing-head", "marketing-head-office", "marketing-staff-ho", "marketing-regional", "marketing-staff"])

      if (!marketingRoles || marketingRoles.length === 0) {
        return NextResponse.json({ 
          success: true,
          users: [],
          data: []
        })
      }

      const roleIds = marketingRoles.map(r => r.id)

      // Now query users by role_id (indexed, much faster)
      let query = supabase
        .from("user_profiles")
        .select(`
          id,
          full_name,
          email,
          role_id,
          is_active,
          roles!user_profiles_role_id_fkey!inner(name, display_name),
          locations!user_profiles_location_id_fkey(name, region)
        `)
        .in("role_id", roleIds)
        .eq("is_active", true)

      // Apply location filter if specified
      if (locationId) {
        query = query.eq("location_id", locationId)
      }

      const { data: users, error } = await query.order("full_name", { ascending: true })

      if (error) throw error

      // Handle array responses from Supabase joins
      const formattedUsers = users?.map(user => {
        const location = Array.isArray(user.locations) ? user.locations[0] : user.locations
        const roles = Array.isArray(user.roles) ? user.roles[0] : user.roles
        
        return {
          ...user,
          locations: location,
          roles: roles,
          role_name: roles?.name
        }
      })

      return NextResponse.json({ 
        success: true,
        users: formattedUsers || [],
        data: formattedUsers || []
      })
    }

    // Default query for all users (admin view)
    let query = supabase
      .from("user_profiles")
      .select(`
        id,
        full_name,
        email,
        role_id,
        location_id,
        department_id,
        is_active,
        created_at,
        updated_at,
        role:roles!user_profiles_role_id_fkey(name, display_name),
        department:departments!user_profiles_department_id_fkey(name),
        location:locations!user_profiles_location_id_fkey(name, region)
      `)

    // Apply location filter if specified
    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    const { data: users, error } = await query.order("created_at", { ascending: false })

    if (error) throw error

    // Handle array responses from Supabase joins (due to FK ambiguity)
    const formattedUsers = users?.map(user => {
      const location = Array.isArray(user.location) ? user.location[0] : user.location
      const role = Array.isArray(user.role) ? user.role[0] : user.role
      const department = Array.isArray(user.department) ? user.department[0] : user.department
      
      return {
        ...user,
        location: location,
        role: role,
        department: department
      }
    })

    return NextResponse.json({ 
      success: true,
      users: formattedUsers || [],
      data: formattedUsers || []
    })
  } catch (error: any) {
    console.error("[v0] Error fetching users:", error)
    return NextResponse.json({ error: error.message, users: [], data: [] }, { status: 500 })
  }
}
