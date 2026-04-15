import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    // Get authenticated user
    const sessionSupabase = await createClient()
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const supabase = getSupabaseAdminClient()

    // Get user's role to determine access
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("role_id, roles!user_profiles_role_id_fkey(name)")
      .eq("id", authUser.id)
      .single()

    const roleName = (userProfile?.roles as any)?.name || ""
    const canViewAll = ["marketing-head-office", "marketing-head", "marketing-staff-ho", "admin", "director"].includes(roleName)

    // Fetch feedback with related data
    console.log("[Feedback API] Fetching feedback with ID:", id)
    const { data: feedback, error } = await supabase
      .from("customer_feedback")
      .select(`
        *,
        reviewer:user_profiles!customer_feedback_reviewed_by_fkey(full_name, email),
        submitter:user_profiles!customer_feedback_submitted_by_fkey(full_name, email)
      `)
      .eq("id", id)
      .single()

    if (error) {
      console.error("[Feedback API] Error fetching feedback:", { id, error, message: error.message, code: error.code })
      return NextResponse.json({ success: false, error: `Feedback not found: ${error.message}` }, { status: 404 })
    }

    if (!feedback) {
      console.error("[Feedback API] No feedback found with ID:", id)
      return NextResponse.json({ success: false, error: "Feedback not found in database" }, { status: 404 })
    }

    console.log("[Feedback API] Successfully fetched feedback:", feedback.id)

    // Check access: either HO Marketing or the submitter themselves
    if (!canViewAll && feedback.submitted_by !== authUser.id) {
      return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 })
    }

    // Feedback is confidential - access already checked above

    return NextResponse.json({ success: true, feedback })
  } catch (error: any) {
    console.error("[Feedback API] Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status, response_notes } = body

    // Get authenticated user
    const sessionSupabase = await createClient()
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const supabase = getSupabaseAdminClient()

    // Verify user is HO Marketing team
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("role_id, roles!user_profiles_role_id_fkey(name)")
      .eq("id", authUser.id)
      .single()

    const roleName = (userProfile?.roles as any)?.name || ""
    const canUpdate = ["marketing-head-office", "marketing-head", "marketing-staff-ho", "admin", "director"].includes(roleName)

    if (!canUpdate) {
      return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 })
    }

    // Update feedback
    const updateData: any = {}
    if (status) {
      updateData.status = status
      // Auto-set reviewed_by and reviewed_at when status changes to in_review, resolved, or closed
      if (["in_review", "resolved", "closed"].includes(status)) {
        updateData.reviewed_by = authUser.id
        updateData.reviewed_at = new Date().toISOString()
      }
    }
    if (body.priority) updateData.priority = body.priority
    if (body.response !== undefined) updateData.response = body.response
    if (body.internal_notes !== undefined) updateData.internal_notes = body.internal_notes

    const { data: feedback, error } = await supabase
      .from("customer_feedback")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("[Feedback API] Error updating feedback:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, feedback })
  } catch (error: any) {
    console.error("[Feedback API] Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    // Get authenticated user
    const sessionSupabase = await createClient()
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const supabase = getSupabaseAdminClient()

    // Only admin can delete feedback
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("role_id, roles!user_profiles_role_id_fkey(name)")
      .eq("id", authUser.id)
      .single()

    const roleName = (userProfile?.roles as any)?.name || ""
    if (roleName !== "admin") {
      return NextResponse.json({ success: false, error: "Only admins can delete feedback" }, { status: 403 })
    }

    const { error } = await supabase
      .from("customer_feedback")
      .delete()
      .eq("id", id)

    if (error) {
      console.error("[Feedback API] Error deleting feedback:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[Feedback API] Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
