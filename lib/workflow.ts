import { getSupabaseAdminClient, createClient } from "@/lib/supabase/server"

export type RequestType = "pest" | "meeting" | "card"

type NextApprover = {
  id: string | null
  role: "marketing-head" | "regional-marketing" | null
}

export async function findHodForUser(userId: string) {
  const supabase = getSupabaseAdminClient()
  // Get requester's department
  const { data: requesterProfile, error: requesterErr } = await supabase
    .from("user_profiles")
    .select("department_id")
    .eq("id", userId)
    .maybeSingle()

  if (requesterErr || !requesterProfile?.department_id) return null

  // Find HOD in same department
  const { data: hodProfile } = await supabase
    .from("user_profiles")
    .select("id")
    .eq("department_id", requesterProfile.department_id)
    .in("role_id", supabase
      .from("roles") as any) // placeholder to satisfy TS; real filter below
  // Simpler: join roles to filter by name
  const { data: hod } = await supabase
    .from("user_profiles")
    .select("id, roles!inner(name)")
    .eq("department_id", requesterProfile.department_id)
    .eq("roles.name", "hod")
    .limit(1)
    .maybeSingle()

  return hod?.id || null
}

export async function getHodLocationType(hodId: string) {
  const supabase = getSupabaseAdminClient()
  const { data: hodProfile } = await supabase
    .from("user_profiles")
    .select("location_id, locations!inner(type)")
    .eq("id", hodId)
    .maybeSingle()
  const locationType = (hodProfile as any)?.locations?.type || ""
  return locationType as string
}

export async function determineNextApprover(hodId: string): Promise<NextApprover> {
  const supabase = getSupabaseAdminClient()
  const locationType = await getHodLocationType(hodId)
  if (locationType === "head-office") {
    // Find head office marketing head
    const { data: mh } = await supabase
      .from("user_profiles")
      .select("id, roles!inner(name), locations!inner(type)")
      .eq("roles.name", "marketing-head")
      .eq("locations.type", "head-office")
      .limit(1)
      .maybeSingle()
    return { id: mh?.id || null, role: "marketing-head" }
  }
  // Regional/local office: find regional marketing lead at HOD's location
  const { data: hod } = await supabase
    .from("user_profiles")
    .select("location_id")
    .eq("id", hodId)
    .maybeSingle()
  const { data: mr } = await supabase
    .from("user_profiles")
    .select("id, roles!inner(name)")
    .in("roles.name", ["regional-marketing", "marketing-regional"])
    .eq("location_id", (hod as any)?.location_id)
    .limit(1)
    .maybeSingle()
  return { id: mr?.id || null, role: "regional-marketing" }
}

export function tableForRequestType(requestType: RequestType): string {
  switch (requestType) {
    case "pest":
      return "pest_requests"
    case "meeting":
      return "meeting_requests"
    case "card":
      return "card_requests"
  }
}

export async function logAudit(action: string, table: string, recordId: string, userId?: string, newValues?: any, oldValues?: any) {
  const supabase = getSupabaseAdminClient()
  await supabase.from("audit_log").insert({
    user_id: userId || null,
    action,
    table_name: table,
    record_id: recordId,
    old_values: oldValues || null,
    new_values: newValues || null,
  })
}

export async function notify(userId: string, title: string, message: string, relatedTable?: string, relatedId?: string) {
  const supabase = getSupabaseAdminClient()
  await supabase.from("notifications").insert({
    user_id: userId,
    title,
    message,
    type: "workflow",
    related_table: relatedTable || null,
    related_id: relatedId || null,
  })
}

export async function initializeApprovalWorkflow(params: {
  requestType: RequestType
  requestId: string
  requestedBy: string
  requesterLocationId?: string
  isNonStaff?: boolean
  clientRegion?: string
}) {
  const supabase = getSupabaseAdminClient()

  // Greater Accra non-staff clients bypass HOD approval → route directly to HO marketing
  if (params.isNonStaff && params.clientRegion?.toLowerCase().includes("accra")) {
    // Find Head Office Marketing Head
    const { data: hoMarketingHead } = await supabase
      .from("user_profiles")
      .select("id, roles!inner(name), locations!inner(type)")
      .eq("roles.name", "marketing-head")
      .eq("locations.type", "head-office")
      .limit(1)
      .maybeSingle()
    
    if (hoMarketingHead?.id) {
      await supabase.from("approval_workflow").insert({
        request_type: params.requestType,
        request_id: params.requestId,
        current_approver_id: hoMarketingHead.id,
        approval_level: 2, // skip HOD level
        status: "pending",
      })
      await notify(hoMarketingHead.id, `New ${params.requestType} request from Greater Accra`, `Ready for marketing assignment.`, tableForRequestType(params.requestType), params.requestId)
      await logAudit("workflow_initialized_accra_bypass", tableForRequestType(params.requestType), params.requestId)
      return
    }
  }

  // Staff requests: route to location marketing immediately AND to HOD for parallel approval tracking
  if (!params.isNonStaff && params.requesterLocationId) {
    // Find marketing head/regional at requester's location
    const { data: locationMarketing } = await supabase
      .from("user_profiles")
      .select("id, roles!inner(name)")
      .in("roles.name", ["marketing-head", "marketing-head-office", "regional-marketing", "marketing-regional"])
      .eq("location_id", params.requesterLocationId)
      .limit(1)
      .maybeSingle()
    
    if (locationMarketing?.id) {
      // Create workflow entry for location marketing (level 2 - assigned status)
      await supabase.from("approval_workflow").insert({
        request_type: params.requestType,
        request_id: params.requestId,
        current_approver_id: locationMarketing.id,
        approval_level: 2,
        status: "visible", // visible but not yet approved by HOD
      })
      await notify(locationMarketing.id, `New ${params.requestType} request for early visibility`, `Request is visible for planning. Awaiting HOD approval.`, tableForRequestType(params.requestType), params.requestId)
    }
  }

  // Traditional HOD approval path (level 1)
  const hodId = await findHodForUser(params.requestedBy)
  if (!hodId) {
    await logAudit("workflow_initialized_no_hod", tableForRequestType(params.requestType), params.requestId)
    return // silently skip if HOD not found
  }

  await supabase.from("approval_workflow").insert({
    request_type: params.requestType,
    request_id: params.requestId,
    current_approver_id: hodId,
    approval_level: 1,
    status: "pending",
  })

  await notify(hodId, `New ${params.requestType} request pending`, `Please review and approve/reject the request.`, tableForRequestType(params.requestType), params.requestId)
  await logAudit("workflow_initialized", tableForRequestType(params.requestType), params.requestId)
}

export async function setRequestStatus(requestType: RequestType, requestId: string, status: string, patch: Record<string, any> = {}) {
  const supabase = getSupabaseAdminClient()
  const table = tableForRequestType(requestType)
  await supabase.from(table).update({ status, ...patch, updated_at: new Date().toISOString() }).eq("id", requestId)
}

export async function completeHodApproval(params: {
  requestType: RequestType
  requestId: string
  hodId: string
  comments?: string
}) {
  const supabase = getSupabaseAdminClient()
  const table = tableForRequestType(params.requestType)

  // update request record
  await supabase
    .from(table)
    .update({
      status: "approved",
      hod_approved: true,
      hod_approval_date: new Date().toISOString(),
      hod_id: params.hodId,
      hod_comments: params.comments || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", params.requestId)

  // update workflow to approved at level 1
  await supabase
    .from("approval_workflow")
    .update({ status: "approved", approved_at: new Date().toISOString() })
    .eq("request_type", params.requestType)
    .eq("request_id", params.requestId)
    .eq("approval_level", 1)

  // route to marketing based on HOD location
  const next = await determineNextApprover(params.hodId)
  if (next.id) {
    await supabase.from("approval_workflow").insert({
      request_type: params.requestType,
      request_id: params.requestId,
      current_approver_id: next.id,
      approval_level: 2,
      status: "pending",
    })
    await notify(next.id, `Approved ${params.requestType} request assigned`, `A request is ready for marketing assignment.`, tableForRequestType(params.requestType), params.requestId)
  }
}

export async function rejectAtHod(params: { requestType: RequestType; requestId: string; hodId: string; comments?: string }) {
  const supabase = getSupabaseAdminClient()
  const table = tableForRequestType(params.requestType)
  await supabase
    .from(table)
    .update({ status: "rejected", hod_approved: false, hod_approval_date: new Date().toISOString(), hod_id: params.hodId, hod_comments: params.comments || null, updated_at: new Date().toISOString() })
    .eq("id", params.requestId)
  await supabase
    .from("approval_workflow")
    .update({ status: "rejected", approved_at: new Date().toISOString(), comments: params.comments || null })
    .eq("request_type", params.requestType)
    .eq("request_id", params.requestId)
    .eq("approval_level", 1)
}

export async function assignForExecution(params: { requestType: RequestType; requestId: string; assigneeId: string; actorId: string }) {
  const supabase = getSupabaseAdminClient()
  const table = tableForRequestType(params.requestType)
  await supabase.from(table).update({ status: "assigned", assigned_to: params.assigneeId, updated_at: new Date().toISOString() }).eq("id", params.requestId)
  await notify(params.assigneeId, `New ${params.requestType} task assigned`, `Please execute the assigned request.`, table, params.requestId)
  await logAudit("assigned", table, params.requestId, params.actorId, { assigned_to: params.assigneeId })
}

export async function markCompleted(params: { requestType: RequestType; requestId: string; actorId: string }) {
  const supabase = getSupabaseAdminClient()
  const table = tableForRequestType(params.requestType)
  await supabase.from(table).update({ status: "completed", updated_at: new Date().toISOString() }).eq("id", params.requestId)
  await logAudit("completed", table, params.requestId, params.actorId)
}
