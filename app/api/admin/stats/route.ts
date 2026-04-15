import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabase = getSupabaseAdminClient()

    // Fetch total users count
    const { count: usersCount, error: usersError } = await supabase
      .from("user_profiles")
      .select("*", { count: "exact", head: true })

    if (usersError) {
      console.error("[v0] Error fetching users count:", usersError)
    }

    // Fetch active roles count
    const { count: rolesCount, error: rolesError } = await supabase
      .from("roles")
      .select("*", { count: "exact", head: true })

    if (rolesError) {
      console.error("[v0] Error fetching roles count:", rolesError)
    }

    // Fetch pending approvals count
    const { count: approvalsCount, error: approvalsError } = await supabase
      .from("request_approvals")
      .select("*", { count: "exact", head: true })
      .eq("approval_status", "pending")

    if (approvalsError) {
      console.error("[v0] Error fetching approvals count:", approvalsError)
    }

    // Fetch recent audit logs for activity
    const { data: auditLogs, error: auditError } = await supabase
      .from("audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5)

    if (auditError) {
      console.error("[v0] Error fetching audit logs:", auditError)
    }

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers: usersCount || 0,
        activeRoles: rolesCount || 0,
        lookupTables: 8, // Static count of lookup tables
        pendingApprovals: approvalsCount || 0,
      },
      recentActivity: auditLogs || [],
    })
  } catch (error) {
    console.error("[v0] Error in admin stats API:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch admin stats" }, { status: 500 })
  }
}
