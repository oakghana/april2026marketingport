import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const supabaseAdmin = getSupabaseAdminClient()

    // Get current user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    console.log(`[Assignment Notifications] Fetching for user: ${user.id}`)

    const notifications: any[] = []

    // Check if user has unviewed assignment notifications (for assigned staff)
    const { data: assignedPestRequests, error: assignedPestError } = await supabaseAdmin
      .from("pest_requests")
      .select(`
        id,
        request_number,
        status,
        assigned_at,
        assigned_by,
        assignment_notes,
        assignment_priority,
        requested_by_user:user_profiles!pest_requests_requested_by_fkey(full_name, email),
        assigned_by_user:user_profiles!pest_requests_assigned_by_fkey(full_name, email)
      `)
      .eq("assigned_to", user.id)
      .eq("assignment_notified", false)
      .not("assigned_at", "is", null)
      .order("assigned_at", { ascending: false })

    if (assignedPestError) {
      console.error("[Assignment Notifications] Error fetching assigned pest requests:", assignedPestError)
    } else if (assignedPestRequests && assignedPestRequests.length > 0) {
      assignedPestRequests.forEach((req: any) => {
        notifications.push({
          id: `pest-assigned-${req.id}`,
          notificationType: "assignment",
          requestType: "pest",
          requestId: req.id,
          requestNumber: req.request_number,
          assignedBy: req.assigned_by_user?.full_name || "Marketing Head",
          assignedAt: req.assigned_at,
          requesterName: req.requested_by_user?.full_name || "Unknown",
          requesterEmail: req.requested_by_user?.email || "",
          priority: req.assignment_priority || "medium",
          notes: req.assignment_notes || null,
          message: `You have been assigned a pest control request${req.assignment_priority === "urgent" ? " (URGENT)" : ""}`
        })
      })
    }

    // Check if user is a requester who hasn't been notified about assignment (for requesting staff)
    const { data: requesterPestNotifications, error: requesterPestError } = await supabaseAdmin
      .from("pest_requests")
      .select(`
        id,
        request_number,
        status,
        assigned_at,
        assigned_to,
        assignment_notes,
        assignment_priority,
        assigned_to_user:user_profiles!pest_requests_assigned_to_fkey(full_name, email)
      `)
      .eq("requested_by", user.id)
      .eq("requester_notified_of_assignment", false)
      .not("assigned_to", "is", null)
      .not("assigned_at", "is", null)
      .order("assigned_at", { ascending: false })

    if (requesterPestError) {
      console.error("[Assignment Notifications] Error fetching requester notifications:", requesterPestError)
    } else if (requesterPestNotifications && requesterPestNotifications.length > 0) {
      requesterPestNotifications.forEach((req: any) => {
        notifications.push({
          id: `pest-requester-${req.id}`,
          notificationType: "requester_assignment",
          requestType: "pest",
          requestId: req.id,
          requestNumber: req.request_number,
          assignedToName: req.assigned_to_user?.full_name || "Marketing Staff",
          assignedToEmail: req.assigned_to_user?.email || "",
          assignedAt: req.assigned_at,
          priority: req.assignment_priority || "medium",
          message: `Your pest control request has been assigned to ${req.assigned_to_user?.full_name || "a staff member"}`
        })
      })
    }

    // Check card requests
    const { data: assignedCardRequests, error: assignedCardError } = await supabaseAdmin
      .from("card_requests")
      .select(`
        id,
        status,
        assigned_at,
        assigned_by,
        assignment_notes,
        requested_by_user:user_profiles!card_requests_requested_by_fkey(full_name, email),
        assigned_by_user:user_profiles!card_requests_assigned_by_fkey(full_name, email)
      `)
      .eq("assigned_to", user.id)
      .eq("assignment_notified", false)
      .not("assigned_at", "is", null)
      .order("assigned_at", { ascending: false })

    if (assignedCardError) {
      console.error("[Assignment Notifications] Error fetching card requests:", assignedCardError)
    } else if (assignedCardRequests && assignedCardRequests.length > 0) {
      assignedCardRequests.forEach((req: any) => {
        notifications.push({
          id: `card-assigned-${req.id}`,
          notificationType: "assignment",
          requestType: "card",
          requestId: req.id,
          requestNumber: req.id,
          assignedBy: req.assigned_by_user?.full_name || "Marketing Head",
          assignedAt: req.assigned_at,
          requesterName: req.requested_by_user?.full_name || "Unknown",
          requesterEmail: req.requested_by_user?.email || "",
          notes: req.assignment_notes || null,
          message: "You have been assigned a business card request"
        })
      })
    }

    // Check meeting requests
    const { data: assignedMeetings, error: assignedMeetingError } = await supabaseAdmin
      .from("meeting_requests")
      .select(`
        id,
        meeting_title,
        status,
        assigned_at,
        assigned_by,
        requested_by_user:user_profiles!meeting_requests_requested_by_fkey(full_name, email),
        assigned_by_user:user_profiles!meeting_requests_assigned_by_fkey(full_name, email)
      `)
      .eq("assigned_to", user.id)
      .eq("assignment_notified", false)
      .not("assigned_at", "is", null)
      .order("assigned_at", { ascending: false })

    if (assignedMeetingError) {
      console.error("[Assignment Notifications] Error fetching meeting requests:", assignedMeetingError)
    } else if (assignedMeetings && assignedMeetings.length > 0) {
      assignedMeetings.forEach((req: any) => {
        notifications.push({
          id: `meeting-assigned-${req.id}`,
          notificationType: "assignment",
          requestType: "meeting",
          requestId: req.id,
          requestNumber: req.id,
          meetingTitle: req.meeting_title,
          assignedBy: req.assigned_by_user?.full_name || "Marketing Head",
          assignedAt: req.assigned_at,
          requesterName: req.requested_by_user?.full_name || "Unknown",
          requesterEmail: req.requested_by_user?.email || "",
          message: `You have been assigned a meeting request: ${req.meeting_title || "N/A"}`
        })
      })
    }

    console.log(`[Assignment Notifications] Found ${notifications.length} assignment notifications`)

    return NextResponse.json({
      success: true,
      notifications,
      count: notifications.length
    })
  } catch (error: any) {
    console.error("[Assignment Notifications] Error:", error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}

// Mark assignment notifications as viewed
export async function PATCH(request: Request) {
  try {
    const supabase = await createClient()
    const supabaseAdmin = getSupabaseAdminClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { notificationIds } = body

    if (!notificationIds || !Array.isArray(notificationIds)) {
      return NextResponse.json(
        { success: false, error: "Invalid notification IDs" },
        { status: 400 }
      )
    }

    console.log(`[Assignment Notifications] Marking ${notificationIds.length} as viewed`)

    const updates = []

    for (const notifId of notificationIds) {
      const parts = notifId.split("-")
      const type = parts[0]
      const subType = parts[1] // "assigned" or "requester"
      const id = parts.slice(2).join("-")

      if (type === "pest") {
        if (subType === "assigned") {
          // Assigned staff viewing notification
          updates.push(
            supabaseAdmin
              .from("pest_requests")
              .update({ 
                assignment_notified: true, 
                assignment_notification_viewed_at: new Date().toISOString() 
              })
              .eq("id", id)
              .eq("assigned_to", user.id)
          )
        } else if (subType === "requester") {
          // Requester viewing notification
          updates.push(
            supabaseAdmin
              .from("pest_requests")
              .update({ 
                requester_notified_of_assignment: true, 
                requester_assignment_notification_viewed_at: new Date().toISOString() 
              })
              .eq("id", id)
              .eq("requested_by", user.id)
          )
        }
      } else if (type === "card") {
        updates.push(
          supabaseAdmin
            .from("card_requests")
            .update({ 
              assignment_notified: true, 
              assignment_notification_viewed_at: new Date().toISOString() 
            })
            .eq("id", id)
            .eq("assigned_to", user.id)
        )
      } else if (type === "meeting") {
        updates.push(
          supabaseAdmin
            .from("meeting_requests")
            .update({ 
              assignment_notified: true, 
              assignment_notification_viewed_at: new Date().toISOString() 
            })
            .eq("id", id)
            .eq("assigned_to", user.id)
        )
      }
    }

    await Promise.all(updates)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[Assignment Notifications] Error marking as viewed:", error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
