import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

// Helper to unify different request tables into a single shape for the HOD UI
function mapRequests({
  rows,
  type,
  profilesById,
  departmentsById,
}: {
  rows: any[]
  type: "pest" | "meeting" | "card" | "hotel"
  profilesById: Map<string, any>
  departmentsById: Map<string, any>
}) {
  return rows.map((r) => {
    const profile = profilesById.get(r.requested_by) || null
    const department = profile ? departmentsById.get(profile.department_id) : null
    const base = {
      id: `${type}:${r.id}`,
      type:
        type === "pest"
          ? "Pest Control"
          : type === "meeting"
            ? "Meeting"
            : type === "card"
              ? "Business Cards"
              : "Hotel",
      requestNumber: r.request_number || r.request_number_ref || r.request_no || r.requestNumber || "",
      requestedBy: profile?.full_name || profile?.name || "Unknown",
      requestedDate: r.created_at || r.meeting_date || r.check_in_date || new Date().toISOString(),
      description: r.description || r.title || r.purpose || "",
      status: r.status || "pending",
      priority: r.priority || "medium",
      department: department?.name || "",
    }
    return base
  })
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get("status") || "all"

    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // HOD's profile and department
    const { data: hodProfile, error: profileErr } = await supabase
      .from("user_profiles")
      .select("id, role_id, department_id")
      .eq("id", user.id)
      .single()

    if (profileErr) throw profileErr

    const { data: roleRow, error: roleErr } = await supabase
      .from("roles")
      .select("id, name")
      .eq("id", hodProfile?.role_id)
      .single()

    if (roleErr) throw roleErr
    if (!hodProfile || roleRow?.name !== "hod") {
      return NextResponse.json({ error: "Forbidden - HOD access required" }, { status: 403 })
    }

    // Fetch staff ids in this department
    const { data: deptStaff, error: staffErr } = await supabase
      .from("user_profiles")
      .select("id, full_name, department_id")
      .eq("department_id", hodProfile.department_id)
      .eq("is_active", true)

    if (staffErr) throw staffErr

    const staffIds = (deptStaff || []).map((s) => s.id)

    // Early return if no staff
    if (!staffIds.length) {
      return NextResponse.json({ requests: [] })
    }

    // Build status filter helper
    const withStatus = (q: any) => (status === "all" ? q : q.eq("status", status))

    // Fetch requests across tables for these staff
    const [pestRes, meetingRes, cardRes, hotelRes] = await Promise.all([
      withStatus(supabase.from("pest_requests").select("id, request_number, requested_by, description, priority, status, created_at").in("requested_by", staffIds)),
      withStatus(supabase.from("meeting_requests").select("id, request_number, requested_by, title, description, status, created_at:meeting_date").in("requested_by", staffIds)),
      withStatus(supabase.from("card_requests").select("id, request_number, requested_by, purpose:description, status, created_at").in("requested_by", staffIds)),
      withStatus(supabase.from("hotel_requests").select("id, request_number, requested_by, purpose:description, status, created_at:check_in_date").in("requested_by", staffIds)),
    ])

    const pest = pestRes.data || []
    const meetings = meetingRes.data || []
    const cards = cardRes.data || []
    const hotels = hotelRes.data || []

    // Collect profile/dept maps to enrich
    const requestedByIds = Array.from(
      new Set([
        ...pest.map((r: any) => r.requested_by),
        ...meetings.map((r: any) => r.requested_by),
        ...cards.map((r: any) => r.requested_by),
        ...hotels.map((r: any) => r.requested_by),
      ].filter(Boolean)),
    )

    const [{ data: profiles }, { data: departments }] = await Promise.all([
      supabase.from("user_profiles").select("id, full_name, department_id").in("id", requestedByIds),
      supabase.from("departments").select("id, name"),
    ])

    const profilesById = new Map((profiles || []).map((p) => [p.id, p]))
    const departmentsById = new Map((departments || []).map((d) => [d.id, d]))

    const unified = [
      ...mapRequests({ rows: pest, type: "pest", profilesById, departmentsById }),
      ...mapRequests({ rows: meetings, type: "meeting", profilesById, departmentsById }),
      ...mapRequests({ rows: cards, type: "card", profilesById, departmentsById }),
      ...mapRequests({ rows: hotels, type: "hotel", profilesById, departmentsById }),
    ]
      // sort newest first
      .sort((a, b) => new Date(b.requestedDate).getTime() - new Date(a.requestedDate).getTime())

    return NextResponse.json({ requests: unified })
  } catch (error: any) {
    console.error("[v0] Error fetching HOD approvals:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient()
    const body = await request.json()
    const { requestId, action, comments } = body

    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // requestId may be undefined because the /[id] PATCH handles id in the URL; support both shapes
    const compositeId: string | undefined = requestId
    if (!compositeId) {
      return NextResponse.json({ error: "Request id is required" }, { status: 400 })
    }

    const [type, rawId] = compositeId.split(":")
    const table =
      type === "pest" ? "pest_requests" : type === "meeting" ? "meeting_requests" : type === "card" ? "card_requests" : type === "hotel" ? "hotel_requests" : null
    if (!table) {
      return NextResponse.json({ error: "Invalid request type" }, { status: 400 })
    }

    const updates: any = {
      status: action === "approve" ? "approved" : "rejected",
      approved_by: user.id,
      approved_at: new Date().toISOString(),
    }
    // Optional: persist comments in a generic column if it exists
    if (comments) {
      updates.approver_comments = comments
    }

    const { error } = await supabase.from(table).update(updates).eq("id", rawId)
    if (error) throw error

    return NextResponse.json({
      success: true,
      message: `Request ${action === "approve" ? "approved" : "rejected"} successfully`,
    })
  } catch (error: any) {
    console.error("[v0] Error processing HOD approval:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}
