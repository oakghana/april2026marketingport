import { NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

/**
 * POST /api/bulk-operations/requests
 * Perform bulk operations on requests (delete, update status, export)
 * Body: { action: "delete" | "update_status" | "export", ids: number[], status?: string, module: string }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, ids, status, module } = body

    if (!action || !ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: "Invalid request. Required: action, ids[]" },
        { status: 400 }
      )
    }

    if (!module || !["pest-requests", "flight-requests", "hotel-requests", "meeting-requests", "card-requests"].includes(module)) {
      return NextResponse.json(
        { error: "Invalid module. Must be one of: pest-requests, flight-requests, hotel-requests, meeting-requests, card-requests" },
        { status: 400 }
      )
    }

    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    // Get current user for authorization
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Fetch user profile for role checking
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, role_id, roles!user_profiles_role_id_fkey(name), locations!user_profiles_location_id_fkey(type)")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    const roleData = userProfile.roles as unknown as { name: string } | null
    const locationData = userProfile.locations as unknown as { type: string } | null
    const roleName = roleData?.name || ""
    const locationType = locationData?.type || ""

    // Only admins, directors, and HODs can perform bulk operations
    const isHeadOffice = locationType === "head-office" || ["admin", "director", "hod"].includes(roleName)

    if (!isHeadOffice) {
      return NextResponse.json(
        { error: "Access denied. Only admins, directors, and HODs can perform bulk operations." },
        { status: 403 }
      )
    }

    // Map module to table name
    const tableName = module.replace("-requests", "_requests")

    switch (action) {
      case "delete":
        return await handleBulkDelete(supabase, tableName, ids)
      
      case "update_status":
        if (!status) {
          return NextResponse.json({ error: "Status is required for update_status action" }, { status: 400 })
        }
        return await handleBulkUpdateStatus(supabase, tableName, ids, status)
      
      case "export":
        return await handleBulkExport(supabase, tableName, ids, module)
      
      default:
        return NextResponse.json({ error: "Invalid action. Must be: delete, update_status, or export" }, { status: 400 })
    }
  } catch (error) {
    console.error("[v0] Error in bulk operations API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

async function handleBulkDelete(supabase: any, tableName: string, ids: number[]) {
  // Soft delete by updating status to cancelled
  const { data, error } = await supabase
    .from(tableName)
    .update({ status: "cancelled", updated_at: new Date().toISOString() })
    .in("id", ids)
    .select("id")

  if (error) {
    console.error("[v0] Error in bulk delete:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    success: true,
    message: `Successfully cancelled ${data.length} requests`,
    affected_ids: data.map((item: any) => item.id),
  })
}

async function handleBulkUpdateStatus(supabase: any, tableName: string, ids: number[], status: string) {
  const { data, error } = await supabase
    .from(tableName)
    .update({ status, updated_at: new Date().toISOString() })
    .in("id", ids)
    .select("id, status")

  if (error) {
    console.error("[v0] Error in bulk status update:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    success: true,
    message: `Successfully updated ${data.length} requests to status: ${status}`,
    affected_ids: data.map((item: any) => item.id),
  })
}

async function handleBulkExport(supabase: any, tableName: string, ids: number[], module: string) {
  // Fetch the requests
  const { data: requests, error } = await supabase
    .from(tableName)
    .select("*")
    .in("id", ids)

  if (error) {
    console.error("[v0] Error fetching requests for bulk export:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  if (!requests || requests.length === 0) {
    return NextResponse.json({ error: "No requests found with provided IDs" }, { status: 404 })
  }

  // Generate CSV
  const headers = ["ID", "Created At", "Status", "Priority", "Description"]
  const rows = requests.map((req: any) => [
    req.id,
    new Date(req.created_at).toLocaleDateString(),
    req.status,
    req.priority || "N/A",
    `"${(req.description || req.purpose || "").replace(/"/g, '""')}"`,
  ])

  const csvContent = [headers.join(","), ...rows.map((row: any[]) => row.join(","))].join("\n")

  return new NextResponse(csvContent, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${module}-bulk-export-${new Date().toISOString().split("T")[0]}.csv"`,
    },
  })
}
