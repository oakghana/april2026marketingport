import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const supabase = getSupabaseAdminClient()

    const [requestsResult, usersResult, paymentsResult] = await Promise.all([
      supabase.from("pest_requests").select("id, status", { count: "exact" }),
      supabase.from("user_profiles").select("id", { count: "exact" }).eq("is_active", true),
      supabase.from("payments").select("amount"),
    ])

    const totalRequests = requestsResult.count || 0
    const pendingApprovals =
      requestsResult.data?.filter((r) => r.status === "pending" || r.status === "submitted").length || 0
    const activeUsers = usersResult.count || 0
    const totalRevenue = paymentsResult.data?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0

    return NextResponse.json({
      totalRequests,
      pendingApprovals,
      totalRevenue,
      activeUsers,
    })
  } catch (error) {
    console.error("Error fetching director stats:", error)
    return NextResponse.json({ error: "Failed to fetch statistics" }, { status: 500 })
  }
}
