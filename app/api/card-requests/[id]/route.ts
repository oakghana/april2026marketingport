import { NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

function parseCardRequestNotes(notes: unknown) {
  if (!notes || typeof notes !== "string") return {}

  try {
    const parsed = JSON.parse(notes)
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

function hydrateCardRequest(record: any) {
  const parsedNotes: any = parseCardRequestNotes(record?.notes)

  return {
    ...record,
    employee_name: record?.employee_name || parsedNotes.employee_name || "",
    job_title: record?.job_title || parsedNotes.job_title || "",
    department: record?.department || parsedNotes.department || "",
    quantity: String(record?.quantity || parsedNotes.quantity || ""),
    phone: record?.phone || parsedNotes.phone || "",
    email: record?.email || parsedNotes.email || "",
    urgency: record?.urgency || parsedNotes.urgency || "standard",
    design_notes: record?.design_notes || parsedNotes.design_notes || "",
    amount: Number(record?.requested_amount ?? parsedNotes.amount ?? 0),
  }
}

/**
 * GET /api/card-requests/[id]
 * Fetch a single card request with full details
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    // Note: card_requests uses numeric IDs, not UUIDs
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, role_id, location_id, roles!inner(name), locations!inner(type)")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const locationType = (userProfile.locations as any)?.type || ""
    const userLocationId = (userProfile as any).location_id

    const { data: cardRequest, error } = await supabase
      .from("card_requests")
      .select(`
        *,
        requester:user_profiles!card_requests_requested_by_fkey(
          id,
          full_name,
          email,
          phone,
          rank,
          location_id,
          departments!user_profiles_department_id_fkey(
            name
          ),
          locations!user_profiles_location_id_fkey(
            name
          )
        )
      `)
      .eq("id", resolvedParams.id)
      .single()

    if (error || !cardRequest) {
      console.error("[v0] Error fetching card request:", error)
      return NextResponse.json({ error: "Card request not found" }, { status: 404 })
    }

    const isHeadOffice = locationType === "head-office" || ["admin", "director", "hod", "marketing-head", "marketing-head-office"].includes(roleName)
    const isOwner = cardRequest.requested_by === authUser.id
    const isRegionalMarketing = roleName.includes("regional-marketing")
    const requesterLocationId = (cardRequest.requester as any)?.location_id
    const isSameLocation = isRegionalMarketing && userLocationId && requesterLocationId && userLocationId === requesterLocationId

    // Allow access if: head office, owner, or regional marketing in same location
    if (!isHeadOffice && !isOwner && !isSameLocation) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Map database field names to frontend interface
    const responseData = hydrateCardRequest(cardRequest)

    return NextResponse.json({ success: true, data: responseData })
  } catch (error) {
    console.error("[v0] Error in GET card request by ID:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

/**
 * PATCH /api/card-requests/[id]
 * Update a card request
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params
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
      .select("id, role_id, location_id, roles!inner(name), locations!inner(type)")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const locationType = (userProfile.locations as any)?.type || ""
    const userLocationId = (userProfile as any).location_id

    const normalizeRole = (role: string) => role?.toLowerCase().replace(/[^a-z0-9]+/g, "-") || ""
    const normalizedRole = normalizeRole(roleName)
    const marketingRoles = new Set([
      "marketing-head",
      "marketing-head-office",
      "marketing-staff",
      "marketing-staff-ho",
      "marketing-regional",
      "regional-marketing",
    ])

    const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office"].includes(normalizedRole)
    const isHeadOffice =
      locationType === "head-office" ||
      isHeadOfficeMarketing ||
      ["admin", "director", "hod"].includes(normalizedRole)
    const isRegionalMarketing = normalizedRole.includes("regional-marketing") || normalizedRole === "marketing-regional"
    const isMarketingRole = marketingRoles.has(normalizedRole)

    const { data: existingRequest } = await supabase
      .from("card_requests")
      .select(`
        requested_by,
        notes,
        requester:user_profiles!card_requests_requested_by_fkey(
          location_id
        )
      `)
      .eq("id", resolvedParams.id)
      .single()

    if (!existingRequest) {
      return NextResponse.json({ error: "Card request not found" }, { status: 404 })
    }

    const isOwner = existingRequest.requested_by === authUser.id
    const requesterLocationId = (existingRequest.requester as any)?.location_id
    const isSameLocation = isRegionalMarketing && userLocationId && requesterLocationId && userLocationId === requesterLocationId

    const canUpdate = isHeadOffice || isOwner || isSameLocation || isMarketingRole

    // Allow update if: head office, owner, regional marketing in same location, or marketing role processing request
    if (!canUpdate) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const body = await request.json()

    const sanitizeNotes = (value: unknown) =>
      typeof value === "string" && value.trim().length ? value.trim() : null

    const parsedExistingNotes: any = parseCardRequestNotes((existingRequest as any).notes)

    // Normalize fields: map 'amount' -> 'requested_amount' if present
    let updatePayload: any = { ...body }
    if (typeof updatePayload.amount !== "undefined") {
      updatePayload.requested_amount = updatePayload.amount
      delete updatePayload.amount
    }

    const noteBackedFields = [
      "employee_name",
      "job_title",
      "department",
      "quantity",
      "phone",
      "email",
      "urgency",
      "design_notes",
      "card_type",
      "purpose",
    ]

    const mergedNotes = {
      ...parsedExistingNotes,
      amount: typeof updatePayload.requested_amount !== "undefined" ? updatePayload.requested_amount : parsedExistingNotes.amount,
    }

    for (const field of noteBackedFields) {
      if (typeof updatePayload[field] !== "undefined") {
        mergedNotes[field] = updatePayload[field]
      }
    }

    if (Object.keys(mergedNotes).length > 0) {
      updatePayload.notes = JSON.stringify(mergedNotes)
    }

    const marketingFieldNames = ["marketing_task_status", "marketing_task_notes"]

    if (isMarketingRole) {
      const marketingPayload: Record<string, any> = {}
      for (const field of marketingFieldNames) {
        if (field in updatePayload) {
          marketingPayload[field] = updatePayload[field]
        }
      }

      if (!Object.keys(marketingPayload).length) {
        return NextResponse.json({ error: "No marketing status provided" }, { status: 400 })
      }

      if (typeof marketingPayload.marketing_task_status !== "undefined") {
        const allowedStatuses = new Set(["pending", "completed"])
        if (!allowedStatuses.has(String(marketingPayload.marketing_task_status))) {
          return NextResponse.json({ error: "Invalid marketing task status" }, { status: 400 })
        }

        if (marketingPayload.marketing_task_status === "completed") {
          marketingPayload.marketing_completed_at = new Date().toISOString()
          marketingPayload.marketing_completed_by = authUser.id
        } else {
          marketingPayload.marketing_completed_at = null
          marketingPayload.marketing_completed_by = null
        }
      }

      marketingPayload.marketing_task_notes = sanitizeNotes(marketingPayload.marketing_task_notes)
      updatePayload = marketingPayload
    } else if (typeof updatePayload.marketing_task_status !== "undefined") {
      const allowedStatuses = new Set(["pending", "completed"])
      if (!allowedStatuses.has(String(updatePayload.marketing_task_status))) {
        return NextResponse.json({ error: "Invalid marketing task status" }, { status: 400 })
      }
      if (updatePayload.marketing_task_status === "completed") {
        updatePayload.marketing_completed_at = new Date().toISOString()
        updatePayload.marketing_completed_by = authUser.id
      } else {
        updatePayload.marketing_completed_at = null
        updatePayload.marketing_completed_by = null
      }
      updatePayload.marketing_task_notes = sanitizeNotes(updatePayload.marketing_task_notes)
    }

    if (!Object.keys(updatePayload).length) {
      return NextResponse.json({ error: "No changes detected" }, { status: 400 })
    }

    let { data, error } = await supabase
      .from("card_requests")
      .update(updatePayload)
      .eq("id", resolvedParams.id)
      .select()
      .single()

    if (error && error.code === "PGRST204") {
      const legacyUpdatePayload: Record<string, any> = {}

      if (typeof updatePayload.card_type !== "undefined") legacyUpdatePayload.card_type = updatePayload.card_type
      if (typeof updatePayload.purpose !== "undefined") legacyUpdatePayload.purpose = updatePayload.purpose
      if (typeof updatePayload.requested_amount !== "undefined") legacyUpdatePayload.requested_amount = updatePayload.requested_amount
      if (typeof updatePayload.notes !== "undefined") legacyUpdatePayload.notes = updatePayload.notes
      if (typeof updatePayload.marketing_task_status !== "undefined") legacyUpdatePayload.marketing_task_status = updatePayload.marketing_task_status
      if (typeof updatePayload.marketing_task_notes !== "undefined") legacyUpdatePayload.marketing_task_notes = updatePayload.marketing_task_notes
      if (typeof updatePayload.marketing_completed_at !== "undefined") legacyUpdatePayload.marketing_completed_at = updatePayload.marketing_completed_at
      if (typeof updatePayload.marketing_completed_by !== "undefined") legacyUpdatePayload.marketing_completed_by = updatePayload.marketing_completed_by

      const retry = await supabase
        .from("card_requests")
        .update(legacyUpdatePayload)
        .eq("id", resolvedParams.id)
        .select()
        .single()

      data = retry.data
      error = retry.error
    }

    if (error) {
      console.error("[v0] Error updating card request:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: hydrateCardRequest(data) })
  } catch (error) {
    console.error("[v0] Error in PATCH card request:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

/**
 * POST /api/card-requests/[id]
 * Mark assignment as complete (for assigned staff)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params
    const body = await request.json()
    const { action, completion_notes } = body
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    const { data: { user: authUser } } = await sessionSupabase.auth.getUser()
    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    if (action === "mark_complete") {
      // Update card request status to completed
      const { error: updateError } = await supabase
        .from("card_requests")
        .update({
          status: "completed",
          marketing_task_status: "completed",
          marketing_completed_at: new Date().toISOString(),
          marketing_completed_by: authUser.id,
          marketing_task_notes: completion_notes || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", resolvedParams.id)
        .eq("assigned_to", authUser.id) // Only assigned person can complete

      if (updateError) {
        console.error("[Card Requests API] Error completing task:", updateError)
        return NextResponse.json(
          { success: false, error: updateError.message },
          { status: 500 }
        )
      }

      // Notify head office marketing head
      const { data: marketingHead } = await supabase
        .from("user_profiles")
        .select("id, roles!inner(name), locations!inner(type)")
        .eq("roles.name", "marketing-head")
        .eq("locations.type", "head-office")
        .limit(1)
        .maybeSingle()

      if (marketingHead?.id) {
        await supabase.from("notifications").insert({
          user_id: marketingHead.id,
          type: "assignment",
          title: "Card Request Task Completed",
          message: `Card request ${resolvedParams.id} has been marked complete by assigned staff`,
          related_id: resolvedParams.id,
          related_type: "card_request",
          action_url: `/dashboard/card-requests/${resolvedParams.id}`,
        })
      }

      return NextResponse.json({
        success: true,
        message: "Task marked as complete. Head office marketing head has been notified.",
      })
    }

    return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 })
  } catch (error: any) {
    console.error("[Card Requests API] Error:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/card-requests/[id]
 * Delete a card request (soft delete)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    // Validate ID format early
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/
    if (!uuidRegex.test(resolvedParams.id)) {
      return NextResponse.json({ error: "Invalid id format. Use the UUID from the list page." }, { status: 400 })
    }

    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, role_id, location_id, roles!inner(name), locations!inner(type)")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const locationType = (userProfile.locations as any)?.type || ""
    const userLocationId = (userProfile as any).location_id

    const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office"].includes(roleName)
    const isHeadOffice = locationType === "head-office" || isHeadOfficeMarketing || ["admin", "director", "hod"].includes(roleName)
    const isRegionalMarketing = roleName.includes("regional-marketing")

    const { data: existingRequest } = await supabase
      .from("card_requests")
      .select(`
        requested_by,
        requester:user_profiles!card_requests_requested_by_fkey(
          location_id
        )
      `)
      .eq("id", resolvedParams.id)
      .single()

    if (!existingRequest) {
      return NextResponse.json({ error: "Card request not found" }, { status: 404 })
    }

    const isOwner = existingRequest.requested_by === authUser.id
    const requesterLocationId = (existingRequest.requester as any)?.location_id
    const isSameLocation = isRegionalMarketing && userLocationId && requesterLocationId && userLocationId === requesterLocationId

    // Allow delete if: head office, owner, or regional marketing in same location
    if (!isHeadOffice && !isOwner && !isSameLocation) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const { data, error } = await supabase
      .from("card_requests")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", resolvedParams.id)
      .select()
      .single()

    if (error) {
      console.error("[v0] Error deleting card request:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!data) {
      return NextResponse.json({ error: "Card request not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, message: "Card request cancelled successfully" })
  } catch (error) {
    console.error("[v0] Error in DELETE card request:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
