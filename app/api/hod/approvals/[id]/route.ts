import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: compositeId } = await params // e.g., 'pest:123'
    const supabase = await createClient()
    const body = await request.json()
    const { action, comments } = body

    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const [type, rawId] = (compositeId || "").split(":")
    const table =
      type === "pest" ? "pest_requests" : type === "meeting" ? "meeting_requests" : type === "card" ? "card_requests" : type === "hotel" ? "hotel_requests" : null
    if (!table || !rawId) {
      return NextResponse.json({ error: "Invalid request id" }, { status: 400 })
    }

    // Get HOD profile to determine location type
    const { data: hodProfile } = await supabase
      .from("user_profiles")
      .select(`
        location_id,
        locations!inner(id, name, type)
      `)
      .eq("id", user.id)
      .single()

    const isHeadOffice = (hodProfile?.locations as any)?.type === "head-office"

    let updates: any = {
      hod_approved: action === "approve",
      hod_approval_date: new Date().toISOString(),
      hod_approved_by: user.id,
      hod_name: user.email, // Will be updated with proper name
    }

    if (action === "approve") {
      // Route based on location and request type
      if (isHeadOffice) {
        // Head Office HOD approvals → Marketing Head approval queue
        updates.status = "hod-approved"
        updates.next_approval_level = "marketing-head"
        updates.awaiting_marketing_approval = true
      } else {
        // Regional HOD approvals → Regional Marketing for estimates/processing  
        if (type === "pest") {
          updates.status = "hod-approved" 
          updates.next_approval_level = "regional-marketing"
          updates.awaiting_regional_processing = true
        } else {
          // Meeting/card requests go to regional marketing for processing
          updates.status = "hod-approved"
          updates.next_approval_level = "regional-marketing"
        }
      }
    } else {
      // Rejected
      updates.status = "rejected"
      updates.rejection_reason = comments
    }

    if (comments) updates.hod_comments = comments

    const { error } = await supabase.from(table).update(updates).eq("id", rawId)
    if (error) throw error

    // Create notification for next approval level
    if (action === "approve") {
      const notificationMessage = isHeadOffice 
        ? `HOD approved ${type} request ${rawId} - ready for Marketing Head review`
        : `HOD approved ${type} request ${rawId} - ready for Regional Marketing processing`
        
      // Find appropriate users for notification
      const targetRole = isHeadOffice ? "marketing-head" : "regional-marketing"
      const { data: targetUsers } = await supabase
        .from("user_profiles")
        .select("id")
        .eq("roles.name", targetRole)
        .eq("is_active", true)

      if (targetUsers && targetUsers.length > 0) {
        const notifications = targetUsers.map(targetUser => ({
          user_id: targetUser.id,
          title: `${type.charAt(0).toUpperCase() + type.slice(1)} Request Approved`,
          message: notificationMessage,
          type: "hod_approval",
          reference_id: rawId,
          reference_type: type,
          created_at: new Date().toISOString()
        }))

        await supabase.from("notifications").insert(notifications)
      }
    }

    return NextResponse.json({
      success: true,
      message: `Request ${action === "approve" ? "approved" : "rejected"} successfully`,
      next_step: action === "approve" ? (isHeadOffice ? "Marketing Head Approval" : "Regional Marketing Processing") : "Completed"
    })
  } catch (error: any) {
    console.error("[v0] Error processing HOD approval:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}
