import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  try {
    const supabase = await createClient()

    // Get authenticated user
    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile with role
    const { data: hodProfile, error: profileErr } = await supabase
      .from("user_profiles")
      .select("id, department_id, role_id")
      .eq("id", authUser.id)
      .single()

    if (profileErr) throw profileErr
    const { data: roleRow, error: roleErr } = await supabase
      .from("roles")
      .select("id, name")
      .eq("id", hodProfile?.role_id)
      .single()

    if (roleErr) throw roleErr
    if (roleRow?.name !== "hod") {
      return NextResponse.json({ error: "Forbidden - HOD access required" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const search = (searchParams.get("search") || "").toLowerCase()

    // Fetch staff in the HOD's department
    const { data: team, error: teamErr } = await supabase
      .from("user_profiles")
      .select("id, full_name, email, phone, rank_id, location_id, created_at, is_active")
      .eq("department_id", hodProfile.department_id)

    if (teamErr) throw teamErr

    const staffIds = (team || []).map((s) => s.id)

    // Fetch lookups
    const [{ data: ranks }, { data: locations }] = await Promise.all([
      supabase.from("ranks").select("id, name"),
      supabase.from("locations").select("id, name"),
    ])
    const rankById = new Map((ranks || []).map((r) => [r.id, r]))
    const locById = new Map((locations || []).map((l) => [l.id, l]))

    // Fetch requests made by these staff to compute simple activity/performance
    const [pestRes, meetRes, cardRes, hotelRes] = await Promise.all([
      supabase.from("pest_requests").select("id, requested_by, status").in("requested_by", staffIds),
      supabase.from("meeting_requests").select("id, requested_by, status").in("requested_by", staffIds),
      supabase.from("card_requests").select("id, requested_by, status").in("requested_by", staffIds),
      supabase.from("hotel_requests").select("id, requested_by, status").in("requested_by", staffIds),
    ])

    const allReqs = [
      ...(pestRes.data || []),
      ...(meetRes.data || []),
      ...(cardRes.data || []),
      ...(hotelRes.data || []),
    ] as Array<{ id: string; requested_by: string; status: string }>

    // Aggregate per staff
    const activity = new Map<string, { submitted: number; approved: number }>()
    for (const s of staffIds) activity.set(s, { submitted: 0, approved: 0 })
    for (const r of allReqs) {
      const agg = activity.get(r.requested_by) || { submitted: 0, approved: 0 }
      agg.submitted += 1
      if (r.status === "approved") agg.approved += 1
      activity.set(r.requested_by, agg)
    }

    const staffOut = (team || []).map((u) => {
      const agg = activity.get(u.id) || { submitted: 0, approved: 0 }
      const perf = agg.submitted > 0 ? Math.round((agg.approved / agg.submitted) * 100) : 0
      return {
        id: u.id,
        name: u.full_name || u.email || "Unnamed",
        email: u.email,
        phone: u.phone || "",
        rank: rankById.get(u.rank_id)?.name || "",
        location: locById.get(u.location_id)?.name || "",
        joinedDate: u.created_at,
        status: u.is_active ? "active" : "inactive",
        requestsSubmitted: agg.submitted,
        requestsApproved: agg.approved,
        performanceScore: perf,
      }
    })

    const filtered = search
      ? staffOut.filter(
          (s) =>
            s.name.toLowerCase().includes(search) ||
            s.email.toLowerCase().includes(search) ||
            (s.rank || "").toLowerCase().includes(search),
        )
      : staffOut

    return NextResponse.json({
      staff: filtered,
      total: filtered.length,
    })
  } catch (error) {
    console.error("Error fetching HOD staff:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
