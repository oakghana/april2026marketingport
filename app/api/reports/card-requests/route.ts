import { NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

const parseCardRequestNotes = (notes: unknown) => {
  if (!notes || typeof notes !== "string") return {}

  try {
    const parsed = JSON.parse(notes)
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

const formatLabel = (value: unknown, fallback = "Not Provided") => {
  const cleaned = String(value ?? "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()

  if (!cleaned) return fallback

  return cleaned.replace(/\b\w/g, (char) => char.toUpperCase())
}

const csvSafe = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`

/**
 * GET /api/reports/card-requests
 * Generate report data for card requests with filtering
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
      .select("id, role_id, location_id, roles!user_profiles_role_id_fkey(name), locations!user_profiles_location_id_fkey(type)")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    const roleName = ((userProfile as any).roles?.name || "").toLowerCase()
    const locationType = ((userProfile as any).locations?.type || "").toLowerCase()

    let query = supabase
      .from("card_requests")
      .select("id, request_number, card_type, purpose, requested_amount, requested_by, status, notes, created_at")
      .order("created_at", { ascending: false })

    if (startDate) query = query.gte("created_at", startDate)
    if (endDate) query = query.lte("created_at", `${endDate}T23:59:59`)
    if (status && status !== "all") query = query.eq("status", status)

    const isHeadOffice =
      locationType === "head-office" ||
      ["admin", "director", "hod", "marketing-head", "marketing-head-office"].includes(roleName)

    if (!isHeadOffice) {
      query = query.eq("requested_by", authUser.id)
    }

    const { data: requests, error } = await query

    if (error) {
      console.error("[Reports] Error fetching card requests:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const normalizedRequests = (requests || []).map((req) => {
      const notes: any = parseCardRequestNotes(req.notes)

      return {
        ...req,
        employee_name: notes.employee_name || "",
        job_title: notes.job_title || "",
        department: notes.department || "",
        quantity: notes.quantity || "",
        phone: notes.phone || "",
        email: notes.email || "",
        urgency: formatLabel(notes.urgency, "Standard"),
        design_notes: notes.design_notes || "",
        amount: Number(req.requested_amount ?? notes.amount ?? 0),
        card_type: formatLabel(req.card_type || notes.card_type, "Standard"),
        purpose: req.purpose || notes.purpose || "",
        status: formatLabel(req.status, "Pending"),
      }
    })

    if (format === "csv") {
      return generateCSV(normalizedRequests)
    }

    return NextResponse.json({
      success: true,
      data: normalizedRequests,
      summary: {
        total: normalizedRequests.length,
        total_amount: normalizedRequests.reduce((sum, req) => sum + Number(req.amount || 0), 0),
        by_status: getSummary(normalizedRequests, "status"),
        by_card_type: getSummary(normalizedRequests, "card_type"),
        by_urgency: getSummary(normalizedRequests, "urgency"),
        date_range: { start: startDate, end: endDate },
      },
    })
  } catch (error) {
    console.error("[Reports] Error in card requests report API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

function generateCSV(requests: any[]) {
  const headers = [
    "Request Number",
    "Submitted On",
    "Employee Name",
    "Job Title",
    "Department",
    "Card Type",
    "Quantity",
    "Phone",
    "Email",
    "Urgency",
    "Purpose",
    "Design Notes",
    "Estimated Cost",
    "Status",
  ]

  const rows = requests.map((req) => [
    csvSafe(req.request_number || `CARD-${String(req.id).slice(0, 8).toUpperCase()}`),
    csvSafe(req.created_at ? new Date(req.created_at).toLocaleDateString() : ""),
    csvSafe(req.employee_name || ""),
    csvSafe(req.job_title || ""),
    csvSafe(req.department || ""),
    csvSafe(req.card_type || ""),
    csvSafe(req.quantity || ""),
    csvSafe(req.phone || ""),
    csvSafe(req.email || ""),
    csvSafe(req.urgency || ""),
    csvSafe(req.purpose || ""),
    csvSafe(req.design_notes || ""),
    csvSafe(Number(req.amount || 0).toFixed(2)),
    csvSafe(req.status || ""),
  ])

  const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n")

  return new NextResponse(csvContent, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="card-requests-report-${new Date().toISOString().split("T")[0]}.csv"`,
    },
  })
}

function getSummary(requests: any[], key: string) {
  const summary: Record<string, number> = {}

  requests.forEach((req) => {
    const label = formatLabel(req[key], "Unknown")
    summary[label] = (summary[label] || 0) + 1
  })

  return summary
}
