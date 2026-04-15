import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabase = await createClient()

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile to check role
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("role")
      .eq("id", user.id)
      .single()

    if (profileError || !profile || profile.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Fetch all users with their profiles
    const { data: users, error: usersError } = await supabase
      .from("user_profiles")
      .select("id, full_name, email, role, is_active, created_at")
      .order("created_at", { ascending: false })

    if (usersError) {
      console.error("[v0] Error fetching users:", usersError)
      return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
    }

    // Calculate statistics
    const totalUsers = users?.length || 0
    const activeUsers = users?.filter((u) => u.is_active).length || 0
    const inactiveUsers = totalUsers - activeUsers

    // Count users by role
    const roleStats =
      users?.reduce(
        (acc, user) => {
          const role = user.role || "unknown"
          acc[role] = (acc[role] || 0) + 1
          return acc
        },
        {} as Record<string, number>,
      ) || {}

    // Get recent users (last 5)
    const recentUsers =
      users?.slice(0, 5).map((u) => ({
        id: u.id,
        name: u.full_name,
        email: u.email,
        role: u.role,
        isActive: u.is_active,
        createdAt: u.created_at,
      })) || []

    return NextResponse.json({
      success: true,
      data: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        roleStats,
        recentUsers,
      },
    })
  } catch (error) {
    console.error("[v0] Admin dashboard API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
