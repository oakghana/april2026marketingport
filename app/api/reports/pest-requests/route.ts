import { NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

/**
 * GET /api/reports/pest-requests
 * Generate report data for pest requests with filtering
 * Query params: startDate, endDate, status, location_id, format (json|csv|pdf)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const status = searchParams.get("status")
    const locationId = searchParams.get("location_id")
    const format = searchParams.get("format") || "json"

    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    // Get current user for authorization and filtering
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Fetch user profile for role-based filtering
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

    // Build query
    let query = supabase
      .from("pest_requests")
      .select(`
        *,
        client:clients(name, email, phone),
        location:locations(name, region, type),
        department:departments(name),
        rank:ranks(name, level),
        requested_by_user:user_profiles!pest_requests_requested_by_fkey(full_name, email),
        assigned_to_user:user_profiles!pest_requests_assigned_to_fkey(full_name, email)
      `)
      .order("created_at", { ascending: false })

    // Apply date filters
    if (startDate) {
      query = query.gte("created_at", startDate)
    }
    if (endDate) {
      query = query.lte("created_at", endDate)
    }

    // Apply status filter
    if (status && status !== "all") {
      query = query.eq("status", status)
    }

    // Apply location filter
    if (locationId) {
      query = query.eq("location_id", parseInt(locationId))
    }

    // Apply role-based filtering
    const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office"].includes(roleName)
    const isHeadOffice = locationType === "head-office" || isHeadOfficeMarketing || ["admin", "director", "hod"].includes(roleName)
    const isRegionalMarketing = roleName === "marketing-regional" && !isHeadOffice

    if (isRegionalMarketing && userLocationId) {
      // Regional marketing only sees their location
      query = query.eq("location_id", userLocationId)
    } else if (!isHeadOffice) {
      // Regular users only see their own requests
      query = query.eq("requested_by", authUser.id)
    }

    const { data: requests, error } = await query

    if (error) {
      console.error("[v0] Error fetching pest requests for report:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Enrich with services count
    const enrichedRequests = await Promise.all(
      (requests || []).map(async (request) => {
        const { data: services } = await supabase
          .from("pest_request_services")
          .select("id, service_id, custom_service_name, quantity")
          .eq("pest_request_id", request.id)

        return {
          ...request,
          contact_person: request.contact_person || request.client_contact || null,
          services_count: services?.length || 0,
          services: services || [],
        }
      })
    )

    // Format based on requested format
    if (format === "csv") {
      return generateCSV(enrichedRequests)
    } else if (format === "pdf") {
      return NextResponse.json({
        success: true,
        message: "PDF generation endpoint. Use POST to generate PDF.",
        data: enrichedRequests,
      })
    }

    // Default JSON response
    return NextResponse.json({
      success: true,
      data: enrichedRequests,
      summary: {
        total: enrichedRequests.length,
        by_status: getStatusSummary(enrichedRequests),
        by_priority: getPrioritySummary(enrichedRequests),
        date_range: { start: startDate, end: endDate },
      },
    })
  } catch (error) {
    console.error("[v0] Error in pest requests report API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

function generateCSV(requests: any[]) {
  const headers = [
    "ID",
    "Request Date",
    "Client",
    "Location",
    "Department",
    "Rank",
    "Contact Person",
    "Status",
    "Priority",
    "Services Count",
    "Requested By",
    "Assigned To",
    "Description",
  ]

  const rows = requests.map((req) => [
    req.id,
    new Date(req.created_at).toLocaleDateString(),
    req.client?.name || req.custom_client_name || "N/A",
    req.location?.name || req.custom_location_name || "N/A",
    req.department?.name || req.custom_department_name || "N/A",
    req.rank?.name || req.custom_rank_name || "N/A",
    req.contact_person || "N/A",
    req.status,
    req.priority,
    req.services_count,
    req.requested_by_user?.full_name || "N/A",
    req.assigned_to_user?.full_name || "N/A",
    `"${(req.description || "").replace(/"/g, '""')}"`,
  ])

  const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n")

  return new NextResponse(csvContent, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="pest-requests-report-${new Date().toISOString().split("T")[0]}.csv"`,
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

function getPrioritySummary(requests: any[]) {
  const summary: Record<string, number> = {}
  requests.forEach((req) => {
    summary[req.priority] = (summary[req.priority] || 0) + 1
  })
  return summary
}
