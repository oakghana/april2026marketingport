import { NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

/**
 * GET /api/reports/meeting-requests
 * Generate report data for meeting requests with filtering
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const status = searchParams.get("status")
    const format = searchParams.get("format") || "json"

    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, location_id, role_id, roles!user_profiles_role_id_fkey!innerroles!user_profiles_role_id_fkey!inner(name), locations!user_profiles_location_id_fkey!inner(locations!user_profiles_location_id_fkey!inner(type)")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const locationType = (userProfile.locations as any)?.type || ""
    const userLocationId = userProfile.location_id

    let query = supabase
      .from("meeting_requests")
      .select(`
        *,
        requester:user_profiles!meeting_requests_requested_by_fkey(
          full_name,
          email,
          phone,
          location_id,
          locations(name, region)
        )
      `)
      .order("created_at", { ascending: false })

    if (startDate) query = query.gte("created_at", startDate)
    if (endDate) query = query.lte("created_at", endDate)
    if (status && status !== "all") query = query.eq("status", status)

    // Role-based filtering
    const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office"].includes(roleName)
    const isHeadOffice = locationType === "head-office" || isHeadOfficeMarketing || ["admin", "director", "hod"].includes(roleName)
    const isRegionalMarketing = roleName === "marketing-regional" && !isHeadOffice

    if (isRegionalMarketing && userLocationId) {
      query = query.eq("requester.location_id", userLocationId)
    } else if (!isHeadOffice) {
      query = query.eq("requested_by", authUser.id)
    }

    const { data: requests, error } = await query

    if (error) {
      console.error("[v0] Error fetching meeting requests for report:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (format === "csv") {
      return generateCSV(requests || [])
    }

    return NextResponse.json({
      success: true,
      data: requests || [],
      summary: {
        total: requests?.length || 0,
        by_status: getStatusSummary(requests || []),
        date_range: { start: startDate, end: endDate },
      },
    })
  } catch (error) {
    console.error("[v0] Error in meeting requests report API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

function generateCSV(requests: any[]) {
  const headers = [
    "ID",
    "Request Date",
    "Meeting Date",
    "Meeting Time",
    "Title",
    "Location",
    "Number of Attendees",
    "Purpose",
    "Status",
    "Requested By",
  ]

  const rows = requests.map((req) => [
    req.id,
    new Date(req.created_at).toLocaleDateString(),
    req.meeting_date ? new Date(req.meeting_date).toLocaleDateString() : "N/A",
    req.meeting_time || "N/A",
    req.title || "N/A",
    req.location || "N/A",
    req.number_of_attendees || "0",
    `"${(req.purpose || "").replace(/"/g, '""')}"`,
    req.status,
    req.requester?.full_name || "N/A",
  ])

  const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n")

  return new NextResponse(csvContent, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="meeting-requests-report-${new Date().toISOString().split("T")[0]}.csv"`,
    },
  })
}

function getStatusSummary(requests: any[]) {
  const summary: Record<string, number> = {}
  requests.forEach((req) => {
    summary[req.status] = (summary[req.status] || 0) + 1
  })
  return summary
}
