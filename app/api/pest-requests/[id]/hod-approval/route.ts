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

    // Update the request with HOD approval status
    const updateData: any = {
      hod_approved: action === "approve",
      hod_approval_date: new Date().toISOString(),
      hod_comments: comments || null,
      hod_id: hod_id || null,
    }

    // If approved, keep status as pending for marketing assignment
    // If rejected, change status to rejected
    if (action === "reject") {
      updateData.status = "rejected"
    }

    const { data, error } = await supabase
      .from("pest_requests")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("[HOD Approval] Error updating pest request:", error)
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      )
    }

    // If approved, create a notification for marketing team
    if (action === "approve") {
      await supabase.from("notifications").insert({
        user_id: null, // Will be picked up by marketing team
        type: "hod_approved_request",
        title: "New HOD Approved Request",
        message: `Pest control request #${id.slice(0, 8)} has been approved by HOD and requires assignment`,
        reference_type: "pest_request",
        reference_id: id,
        created_at: new Date().toISOString(),
      })
    }

    console.log(`[HOD Approval] Pest request ${id} ${action}d by HOD ${hod_id}`)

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
