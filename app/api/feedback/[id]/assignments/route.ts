import { NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

const HO_MARKETING_ROLES = ["marketing-head-office", "marketing-head", "marketing-staff-ho", "admin", "director"]
const ASSIGN_ALLOWED_ROLES = ["marketing-head-office", "marketing-head", "admin", "director"]

async function getAuthContext() {
  const sessionClient = await createClient()
  const {
    data: { user },
  } = await sessionClient.auth.getUser()

  if (!user) {
    return { user: null, roleName: null }
  }

  const supabase = getSupabaseAdminClient()
  const { data: profile } = await supabase
    .from("user_profiles")
    .select("id, roles!user_profiles_role_id_fkey(name)")
    .eq("id", user.id)
    .single()

  const roleName = (profile?.roles as any)?.name || ""
  return { user, roleName, supabase }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: feedbackId } = await params
    const { user, roleName, supabase } = await getAuthContext()
    if (!user || !supabase) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const canViewAll = HO_MARKETING_ROLES.includes(roleName || "")

    let query = supabase
      .from("feedback_assignments")
      .select(
        `*,
        assignee:user_profiles!feedback_assignments_assigned_to_fkey(id, full_name, email),
        assigner:user_profiles!feedback_assignments_assigned_by_fkey(id, full_name, email)
      `,
      )
      .eq("feedback_id", feedbackId)
      .order("created_at", { ascending: true })

    if (!canViewAll) {
      query = query.eq("assigned_to", user.id)
    }

    const { data, error } = await query

    if (error) {
      console.error("[FeedbackAssignments] Failed to fetch assignments", error)
      return NextResponse.json({ success: false, error: "Unable to load assignments" }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: data || [] })
  } catch (error) {
    console.error("[FeedbackAssignments] Unexpected GET error", error)
    return NextResponse.json({ success: false, error: "Unexpected server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: feedbackId } = await params
    const body = await request.json()
    const assignedTo = body.assigned_to as string | undefined
    const dueAt = body.due_at as string | undefined
    const instructions = body.instructions as string | undefined

    if (!assignedTo) {
      return NextResponse.json({ success: false, error: "Assigned staff is required" }, { status: 400 })
    }

    const { user, roleName, supabase } = await getAuthContext()
    if (!user || !supabase) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    if (!ASSIGN_ALLOWED_ROLES.includes(roleName || "")) {
      return NextResponse.json({ success: false, error: "Only HO marketing heads can assign feedback" }, { status: 403 })
    }

    // Verify feedback exists
    const { data: feedbackRecord, error: feedbackError } = await supabase
      .from("customer_feedback")
      .select("id")
      .eq("id", feedbackId)
      .single()

    if (feedbackError || !feedbackRecord) {
      return NextResponse.json({ success: false, error: "Feedback entry not found" }, { status: 404 })
    }

    // Verify assignee is marketing staff (any location - HO or Regional)
    const { data: assigneeProfile, error: assigneeError } = await supabase
      .from("user_profiles")
      .select("id, roles!user_profiles_role_id_fkey(name), is_active, location_name")
      .eq("id", assignedTo)
      .single()

    if (assigneeError || !assigneeProfile) {
      return NextResponse.json({ success: false, error: "Selected staff not found" }, { status: 404 })
    }

    const assigneeRole = (assigneeProfile.roles as any)?.name || ""
    const MARKETING_ROLES = [
      "marketing-head-office", 
      "marketing-head", 
      "marketing-staff-ho",
      "marketing-staff",
      "regional-marketing"
    ]
    
    if (!MARKETING_ROLES.includes(assigneeRole)) {
      return NextResponse.json({ 
        success: false, 
        error: "Assignee must be marketing staff (Head Office or Regional)" 
      }, { status: 400 })
    }

    console.log("[FeedbackAssignments] Assigning feedback to:", {
      assignee: assigneeProfile.id,
      role: assigneeRole,
      location: assigneeProfile.location_name || "Head Office"
    })

    const assignmentPayload: Record<string, any> = {
      feedback_id: feedbackId,
      assigned_to: assignedTo,
      assigned_by: user.id,
      instructions: instructions?.trim() || null,
      status: "pending",
    }

    if (dueAt) {
      assignmentPayload.due_at = new Date(dueAt).toISOString()
    }

    const { data: assignment, error } = await supabase
      .from("feedback_assignments")
      .insert(assignmentPayload)
      .select(
        `*,
        assignee:user_profiles!feedback_assignments_assigned_to_fkey(id, full_name, email),
        assigner:user_profiles!feedback_assignments_assigned_by_fkey(id, full_name, email)
      `,
      )
      .single()

    if (error) {
      console.error("[FeedbackAssignments] Failed to create assignment", error)
      return NextResponse.json({ success: false, error: "Unable to create assignment" }, { status: 500 })
    }

    // Move feedback to "in_review" when assignment created
    await supabase
      .from("customer_feedback")
      .update({ status: "in_review", reviewed_by: user.id, reviewed_at: new Date().toISOString() })
      .eq("id", feedbackId)

    return NextResponse.json({ success: true, assignment })
  } catch (error) {
    console.error("[FeedbackAssignments] Unexpected POST error", error)
    return NextResponse.json({ success: false, error: "Unexpected server error" }, { status: 500 })
  }
}
