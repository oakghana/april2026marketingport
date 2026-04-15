import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    
    // Get user from session
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.id
    const { searchParams } = new URL(request.url)
    const unreadOnly = searchParams.get("unreadOnly") === "true"
    const limit = parseInt(searchParams.get("limit") || "50")

    console.log("[Notifications API] Fetching notifications for user:", userId)

    // Build query
    let query = supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit)

    if (unreadOnly) {
      query = query.eq("is_read", false)
    }

    const { data: notifications, error } = await query

    if (error) {
      console.error("[Notifications API] Error fetching notifications:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    console.log("[Notifications API] Found notifications:", notifications?.length || 0)

    return NextResponse.json({ 
      success: true, 
      notifications: notifications || [],
      unreadCount: notifications?.filter(n => !n.is_read).length || 0
    })
  } catch (error: any) {
    console.error("[Notifications API] Error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    
    // Get user from session (for admin/system creating notifications)
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const {
      user_id,
      type,
      title,
      message,
      emoji,
      action_label,
      action_url,
      related_id,
      related_type,
    } = body

    console.log("[Notifications API] Creating notification:", { user_id, type, title })

    // Create notification
    const { data: notification, error } = await supabase
      .from("notifications")
      .insert({
        user_id,
        type,
        title,
        message,
        emoji,
        action_label,
        action_url,
        related_id,
        related_type,
        is_read: false,
        created_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("[Notifications API] Error creating notification:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    console.log("[Notifications API] Notification created:", notification.id)

    return NextResponse.json({ success: true, notification })
  } catch (error: any) {
    console.error("[Notifications API] Error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    
    // Get user from session
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.id
    const body = await request.json()
    const { notificationIds, markAsRead } = body

    console.log("[Notifications API] Marking notifications:", { notificationIds, markAsRead })

    // Update notifications
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: markAsRead })
      .eq("user_id", userId)
      .in("id", notificationIds)

    if (error) {
      console.error("[Notifications API] Error updating notifications:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    console.log("[Notifications API] Updated successfully")

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[Notifications API] Error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
