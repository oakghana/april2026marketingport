import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const supabase = await createClient()

    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile to verify HOD role
    const { data: profile, error: profileErr } = await supabase
      .from("user_profiles")
      .select("id, department_id, role_id")
      .eq("id", user.id)
      .single()

    if (profileErr) throw profileErr
    const { data: roleRow, error: roleErr } = await supabase
      .from("roles")
      .select("id, name")
      .eq("id", profile?.role_id)
      .single()

    if (roleErr) throw roleErr
    if (!profile || roleRow?.name !== "hod") {
      return NextResponse.json({ error: "Forbidden - HOD access required" }, { status: 403 })
    }

    const departmentId = profile.department_id

    // Department staff
    const { data: staff, error: staffErr } = await supabase
      .from("user_profiles")
      .select("id")
      .eq("department_id", departmentId)
      .eq("is_active", true)

    if (staffErr) throw staffErr
    const staffIds = (staff || []).map((s) => s.id)

    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    // When no staff, return zeros
    if (!staffIds.length) {
      return NextResponse.json({
        totalStaff: 0,
        pendingApprovals: 0,
        approvedThisMonth: 0,
        departmentRequests: 0,
        staffRequests: 0,
        meetingsScheduled: 0,
        performanceScore: 0,
      })
    }

    // Helper to count across a table
    const count = async (table: string, filters: (q: any) => any) => {
      const { count } = await filters(
        supabase.from(table).select("id", { count: "exact", head: true }).in("requested_by", staffIds),
      )
      return count || 0
    }

    const [pendingPest, pendingMeetings, pendingCards, pendingHotels, monthPest, monthMeetings, monthCards, monthHotels, futureMeetings] =
      await Promise.all([
        count("pest_requests", (q) => q.eq("status", "pending")),
        count("meeting_requests", (q) => q.eq("status", "pending")),
        count("card_requests", (q) => q.eq("status", "pending")),
        count("hotel_requests", (q) => q.eq("status", "pending")),
        count("pest_requests", (q) => q.gte("created_at", startOfMonth.toISOString())),
        count("meeting_requests", (q) => q.gte("created_at", startOfMonth.toISOString())),
        count("card_requests", (q) => q.gte("created_at", startOfMonth.toISOString())),
        count("hotel_requests", (q) => q.gte("created_at", startOfMonth.toISOString())),
        // meetings scheduled => upcoming or in month
        count("meeting_requests", (q) => q.gte("meeting_date", new Date().toISOString())),
      ])

    // Approximate performance as approval rate this month
    const [approvedPest, approvedMeetings, approvedCards, approvedHotels, rejectedPest, rejectedMeetings, rejectedCards, rejectedHotels] =
      await Promise.all([
        count("pest_requests", (q) => q.eq("status", "approved").gte("approved_at", startOfMonth.toISOString())),
        count("meeting_requests", (q) => q.eq("status", "approved").gte("approved_at", startOfMonth.toISOString())),
        count("card_requests", (q) => q.eq("status", "approved").gte("approved_at", startOfMonth.toISOString())),
        count("hotel_requests", (q) => q.eq("status", "approved").gte("approved_at", startOfMonth.toISOString())),
        count("pest_requests", (q) => q.eq("status", "rejected").gte("approved_at", startOfMonth.toISOString())),
        count("meeting_requests", (q) => q.eq("status", "rejected").gte("approved_at", startOfMonth.toISOString())),
        count("card_requests", (q) => q.eq("status", "rejected").gte("approved_at", startOfMonth.toISOString())),
        count("hotel_requests", (q) => q.eq("status", "rejected").gte("approved_at", startOfMonth.toISOString())),
      ])

    const pendingApprovals = pendingPest + pendingMeetings + pendingCards + pendingHotels
    const departmentRequests = monthPest + monthMeetings + monthCards + monthHotels
    const approvedThisMonth = approvedPest + approvedMeetings + approvedCards + approvedHotels
    const decisions = approvedThisMonth + rejectedPest + rejectedMeetings + rejectedCards + rejectedHotels
    const performanceScore = decisions > 0 ? Math.round((approvedThisMonth / decisions) * 100) : 0

    return NextResponse.json({
      totalStaff: staffIds.length,
      pendingApprovals,
      approvedThisMonth,
      departmentRequests,
      staffRequests: departmentRequests,
      meetingsScheduled: futureMeetings,
      performanceScore,
    })
  } catch (error: any) {
    console.error("[v0] Error fetching HOD dashboard:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}
