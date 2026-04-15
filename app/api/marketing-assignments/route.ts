import { NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"
import { normalizeRoleName } from "@/lib/roles"

export async function GET(request: NextRequest) {
  try {
    const sessionClient = await createClient()
    const adminClient = getSupabaseAdminClient()

    const {
      data: { user },
    } = await sessionClient.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile with role
    const { data: userProfile } = await adminClient
      .from("user_profiles")
      .select("id, roles(name)")
      .eq("id", user.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    const normalizedRole = normalizeRoleName((userProfile.roles as any)?.name || "")
    const { searchParams } = new URL(request.url)
    const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!) : undefined

    // Query assignments
    let query = adminClient
      .from("marketing_team_assignments")
      .select(`
        *,
        assigned_to_user:user_profiles!marketing_team_assignments_assigned_to_fkey(id, full_name, email),
        assigned_by_user:user_profiles!marketing_team_assignments_assigned_by_fkey(id, full_name, email),
        pest_request:pest_requests(
          id,
          location:locations(id, name, region, type)
        )
      `)
      .order("created_at", { ascending: false })

    // Marketing staff can only see their own assignments
    // Marketing heads can see all assignments
    if (normalizedRole.includes("staff") && !normalizedRole.includes("head")) {
      query = query.eq("assigned_to", user.id)
    }

    if (limit) {
      query = query.limit(limit)
    }

    const { data: assignments, error } = await query

    if (error) {
      console.error("[Marketing Assignments API] Error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Transform data to match UI expectations
    const transformedAssignments = (assignments || []).map((assignment: any) => ({
      id: assignment.id,
      title: assignment.task_description || assignment.task_type || "Task",
      description: assignment.notes || "",
      status: assignment.completion_status || "pending",
      priority: assignment.priority || "medium",
      due_date: assignment.due_date || assignment.created_at,
      assigned_date: assignment.created_at,
      task_type: assignment.task_type || "general",
      completion_status: assignment.completion_status,
      completed_at: assignment.completed_at,
      completed_by: assignment.completed_by,
      completion_notes: assignment.completion_notes,
      assigned_to_user: assignment.assigned_to_user,
      assigned_by_user: assignment.assigned_by_user,
      location: assignment.pest_request?.location || null,
    }))

    return NextResponse.json({ success: true, data: transformedAssignments })
  } catch (error: any) {
    console.error("[Marketing Assignments API] Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const sessionClient = await createClient()
    const adminClient = getSupabaseAdminClient()

    const {
      data: { user },
    } = await sessionClient.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { assignmentId, action, notes } = body

    if (!assignmentId || !action) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Get the assignment
    const { data: assignment, error: fetchError } = await adminClient
      .from("marketing_team_assignments")
      .select("*, assigned_to")
      .eq("id", assignmentId)
      .single()

    if (fetchError || !assignment) {
      return NextResponse.json({ error: "Assignment not found" }, { status: 404 })
    }

    // Verify the user is assigned to this task
    if (assignment.assigned_to !== user.id) {
      return NextResponse.json({ error: "You are not assigned to this task" }, { status: 403 })
    }

    let updateData: any = {}

    if (action === "mark_complete") {
      updateData = {
        completion_status: "completed",
        completed_at: new Date().toISOString(),
        completed_by: user.id,
        completion_notes: notes || null,
      }
    } else if (action === "mark_in_progress") {
      updateData = {
        completion_status: "in_progress",
      }
    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 })
    }

    const { data: updatedAssignment, error: updateError } = await adminClient
      .from("marketing_team_assignments")
      .update(updateData)
      .eq("id", assignmentId)
      .select(`
        *,
        assigned_to_user:user_profiles!marketing_team_assignments_assigned_to_fkey(id, full_name, email)
      `)
      .single()

    if (updateError) {
      console.error("[Marketing Assignments API] Update error:", updateError)
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: updatedAssignment })
  } catch (error: any) {
    console.error("[Marketing Assignments API] Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
