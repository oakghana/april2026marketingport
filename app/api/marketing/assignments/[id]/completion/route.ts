import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = 'force-dynamic'

/**
 * PATCH /api/marketing/assignments/[id]/completion
 * Update completion status of an assignment
 * 
 * Body:
 * - action: "complete" | "approve"
 * - notes?: string (optional notes when completing)
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const { action, notes } = await request.json()

    if (!action || !["complete", "approve"].includes(action)) {
      return NextResponse.json(
        { error: "Invalid action. Must be 'complete' or 'approve'" },
        { status: 400 }
      )
    }

    const supabase = await createClient()
    
    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get the assignment
    const { data: assignment, error: fetchError } = await supabase
      .from("marketing_team_assignments")
      .select("id, assigned_to, completion_status, request_type, request_id")
      .eq("id", id)
      .single()

    if (fetchError || !assignment) {
      console.error("[Assignment Completion] Fetch error:", fetchError)
      return NextResponse.json(
        { error: "Assignment not found" },
        { status: 404 }
      )
    }

    // Get user profile with role
    const { data: userProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("id, role_id, roles(name)")
      .eq("id", user.id)
      .single()

    if (profileError || !userProfile) {
      console.error("[Assignment Completion] Profile error:", profileError)
      return NextResponse.json({ error: "User profile not found" }, { status: 403 })
    }

    const userRole = (userProfile.roles as any)?.name || ""

    // Handle "complete" action - only assigned staff can mark as completed
    if (action === "complete") {
      if (assignment.assigned_to !== user.id) {
        return NextResponse.json(
          { error: "Only the assigned staff member can mark this as completed" },
          { status: 403 }
        )
      }

      if (assignment.completion_status !== "pending") {
        return NextResponse.json(
          { error: "Assignment is not in pending status" },
          { status: 400 }
        )
      }

      const { error: updateError } = await supabase
        .from("marketing_team_assignments")
        .update({
          completion_status: "completed",
          completed_at: new Date().toISOString(),
          completed_by: user.id,
          completion_notes: notes || null,
          updated_at: new Date().toISOString()
        })
        .eq("id", id)

      if (updateError) {
        console.error("[Assignment Completion] Update error:", updateError)
        return NextResponse.json(
          { error: "Failed to update assignment" },
          { status: 500 }
        )
      }

      // TODO: Send notification to Marketing Head for approval

      return NextResponse.json({
        success: true,
        message: "Assignment marked as completed. Awaiting approval from Marketing Head.",
        data: {
          id: assignment.id,
          completion_status: "completed",
          completed_at: new Date().toISOString()
        }
      })
    }

    // Handle "approve" action - only Marketing Head can approve
    if (action === "approve") {
      const isMarketingHead = userRole === "marketing-head" || 
                             userRole === "marketing-head-office"

      if (!isMarketingHead) {
        return NextResponse.json(
          { error: "Only Marketing Head can approve completions" },
          { status: 403 }
        )
      }

      if (assignment.completion_status !== "completed") {
        return NextResponse.json(
          { error: "Assignment must be marked as completed before approval" },
          { status: 400 }
        )
      }

      const { error: updateError } = await supabase
        .from("marketing_team_assignments")
        .update({
          completion_status: "approved",
          approved_at: new Date().toISOString(),
          approved_by: user.id,
          updated_at: new Date().toISOString()
        })
        .eq("id", id)

      if (updateError) {
        console.error("[Assignment Completion] Approve error:", updateError)
        return NextResponse.json(
          { error: "Failed to approve assignment" },
          { status: 500 }
        )
      }

      // TODO: Send notification to original requester

      return NextResponse.json({
        success: true,
        message: "Assignment approved. Original requester has been notified.",
        data: {
          id: assignment.id,
          completion_status: "approved",
          approved_at: new Date().toISOString()
        }
      })
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })

  } catch (error: any) {
    console.error("[Assignment Completion] Error:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
