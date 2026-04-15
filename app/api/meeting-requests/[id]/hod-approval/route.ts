import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { action, comments, hod_id } = body

    if (!action || !["approve", "reject"].includes(action)) {
      return NextResponse.json(
        { success: false, error: "Invalid action" },
        { status: 400 }
      )
    }

    if (action === "reject" && !comments) {
      return NextResponse.json(
        { success: false, error: "Comments required for rejection" },
        { status: 400 }
      )
    }

    const supabase = getSupabaseAdminClient()

    const updateData: any = {
      hod_approved: action === "approve",
      hod_approval_date: new Date().toISOString(),
      hod_comments: comments || null,
      hod_id: hod_id || null,
    }

    if (action === "reject") {
      updateData.status = "rejected"
    }

    const { data, error } = await supabase
      .from("meeting_requests")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("[HOD Approval] Error updating meeting request:", error)
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      )
    }

    if (action === "approve") {
      await supabase.from("notifications").insert({
        user_id: null,
        type: "hod_approved_request",
        title: "New HOD Approved Meeting Request",
        message: `Meeting request #${id.slice(0, 8)} has been approved by HOD`,
        reference_type: "meeting_request",
        reference_id: id,
        created_at: new Date().toISOString(),
      })
    }

    console.log(`[HOD Approval] Meeting request ${id} ${action}d by HOD ${hod_id}`)

    return NextResponse.json({
      success: true,
      data,
      message: `Request ${action}d successfully`,
    })
  } catch (error: any) {
    console.error("[HOD Approval] Error:", error)
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
