import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "50")
    const status = searchParams.get("status") // 'sent', 'failed', 'pending'
    const emailType = searchParams.get("type") // 'request_submitted', etc.
    const search = searchParams.get("search") // Search by email or name

    const supabase = getSupabaseAdminClient()
    const offset = (page - 1) * limit

    // Build query
    let query = supabase
      .from("email_logs")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1)

    // Apply filters
    if (status) {
      query = query.eq("status", status)
    }

    if (emailType) {
      query = query.eq("email_type", emailType)
    }

    if (search) {
      query = query.or(`recipient_email.ilike.%${search}%,recipient_name.ilike.%${search}%`)
    }

    const { data: logs, error, count } = await query

    if (error) {
      console.error("[Email Logs API] Error fetching logs:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: logs,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    })
  } catch (error) {
    console.error("[Email Logs API] Unexpected error:", error)
    return NextResponse.json(
      { success: false, error: "Failed to fetch email logs" },
      { status: 500 }
    )
  }
}

// Get email statistics
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action } = body

    if (action === "stats") {
      const supabase = getSupabaseAdminClient()

      // Get counts by status
      const [
        { count: totalSent },
        { count: totalFailed },
        { count: totalPending },
        { count: totalToday },
      ] = await Promise.all([
        supabase.from("email_logs").select("*", { count: "exact", head: true }).eq("status", "sent"),
        supabase.from("email_logs").select("*", { count: "exact", head: true }).eq("status", "failed"),
        supabase.from("email_logs").select("*", { count: "exact", head: true }).eq("status", "pending"),
        supabase
          .from("email_logs")
          .select("*", { count: "exact", head: true })
          .gte("created_at", new Date(new Date().setHours(0, 0, 0, 0)).toISOString()),
      ])

      // Get counts by type
      const { data: typeBreakdown } = await supabase
        .from("email_logs")
        .select("email_type")
        .then(({ data }) => {
          const counts: Record<string, number> = {}
          data?.forEach((log) => {
            counts[log.email_type] = (counts[log.email_type] || 0) + 1
          })
          return { data: counts }
        })

      return NextResponse.json({
        success: true,
        stats: {
          total: (totalSent || 0) + (totalFailed || 0) + (totalPending || 0),
          sent: totalSent || 0,
          failed: totalFailed || 0,
          pending: totalPending || 0,
          today: totalToday || 0,
          byType: typeBreakdown,
        },
      })
    }

    return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 })
  } catch (error) {
    console.error("[Email Logs API] Error in POST:", error)
    return NextResponse.json({ success: false, error: "Failed to process request" }, { status: 500 })
  }
}
