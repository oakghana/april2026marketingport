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

    console.log(`[Completion Notifications] Fetching for user: ${user.id}`)

    // Fetch all completed requests where this user is the requester
    // and they haven't been notified yet (we'll track this with a viewed flag)
    
    const notifications: any[] = []

    // Check pest requests
    const { data: pestRequests, error: pestError } = await supabaseAdmin
      .from("pest_requests")
      .select(`
        id,
        request_number,
        status,
        completed_at,
        completed_by,
        completion_notes,
        user_profiles!pest_requests_completed_by_fkey(full_name)
      `)
      .eq("requested_by", user.id)
      .eq("status", "completed")
      .eq("completion_notified", false)
      .order("completed_at", { ascending: false })

    if (pestError) {
      console.error("[Completion Notifications] Error fetching pest requests:", pestError)
    } else if (pestRequests && pestRequests.length > 0) {
      pestRequests.forEach((req: any) => {
        notifications.push({
          id: `pest-${req.id}`,
          requestType: "pest",
          requestId: req.id,
          requestNumber: req.request_number,
          completedBy: req.user_profiles?.full_name || "Marketing Team",
          completedAt: req.completed_at,
          message: req.completion_notes || "Your pest control request has been completed successfully."
        })
      })
    }

    // Check card requests
    const { data: cardRequests, error: cardError } = await supabaseAdmin
      .from("card_requests")
      .select(`
        id,
        status,
        completed_at,
        completed_by,
        completion_notes,
        user_profiles!card_requests_completed_by_fkey(full_name)
      `)
      .eq("requested_by", user.id)
      .eq("status", "completed")
      .eq("completion_notified", false)
      .order("completed_at", { ascending: false })

    if (cardError) {
      console.error("[Completion Notifications] Error fetching card requests:", cardError)
    } else if (cardRequests && cardRequests.length > 0) {
      cardRequests.forEach((req: any) => {
        notifications.push({
          id: `card-${req.id}`,
          requestType: "card",
          requestId: req.id,
          requestNumber: req.id,
          completedBy: req.user_profiles?.full_name || "Marketing Team",
          completedAt: req.completed_at,
          message: req.completion_notes || "Your business card request has been completed successfully."
        })
      })
    }

    // Check flight requests
    const { data: flightRequests, error: flightError } = await supabaseAdmin
      .from("flight_requests")
      .select(`
        id,
        status,
        completed_at,
        completed_by,
        completion_notes,
        user_profiles!flight_requests_completed_by_fkey(full_name)
      `)
      .eq("requested_by", user.id)
      .eq("status", "completed")
      .eq("completion_notified", false)
      .order("completed_at", { ascending: false })

    if (flightError) {
      console.error("[Completion Notifications] Error fetching flight requests:", flightError)
    } else if (flightRequests && flightRequests.length > 0) {
      flightRequests.forEach((req: any) => {
        notifications.push({
          id: `flight-${req.id}`,
          requestType: "flight",
          requestId: req.id,
          requestNumber: req.id,
          completedBy: req.user_profiles?.full_name || "Marketing Team",
          completedAt: req.completed_at,
          message: req.completion_notes || "Your flight booking request has been completed successfully."
        })
      })
    }

    // Check hotel requests
    const { data: hotelRequests, error: hotelError } = await supabaseAdmin
      .from("hotel_requests")
      .select(`
        id,
        status,
        completed_at,
        completed_by,
        completion_notes,
        user_profiles!hotel_requests_completed_by_fkey(full_name)
      `)
      .eq("requested_by", user.id)
      .eq("status", "completed")
      .eq("completion_notified", false)
      .order("completed_at", { ascending: false })

    if (hotelError) {
      console.error("[Completion Notifications] Error fetching hotel requests:", hotelError)
    } else if (hotelRequests && hotelRequests.length > 0) {
      hotelRequests.forEach((req: any) => {
        notifications.push({
          id: `hotel-${req.id}`,
          requestType: "hotel",
          requestId: req.id,
          requestNumber: req.id,
          completedBy: req.user_profiles?.full_name || "Marketing Team",
          completedAt: req.completed_at,
          message: req.completion_notes || "Your hotel booking request has been completed successfully."
        })
      })
    }

    console.log(`[Completion Notifications] Found ${notifications.length} notifications`)

    return NextResponse.json({
      success: true,
      notifications,
      count: notifications.length
    })
  } catch (error: any) {
    console.error("[Completion Notifications] Error:", error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}

// Mark notifications as viewed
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

    console.log(`[Completion Notifications] Marking ${notificationIds.length} as viewed`)

    // Update each request type
    const updates = []

    for (const notifId of notificationIds) {
      const [type, id] = notifId.split("-")

      if (type === "pest") {
        updates.push(
          supabaseAdmin
            .from("pest_requests")
            .update({ completion_notified: true, notification_viewed_at: new Date().toISOString() })
            .eq("id", id)
            .eq("requested_by", user.id)
        )
      } else if (type === "card") {
        updates.push(
          supabaseAdmin
            .from("card_requests")
            .update({ completion_notified: true, notification_viewed_at: new Date().toISOString() })
            .eq("id", id)
            .eq("requested_by", user.id)
        )
      } else if (type === "flight") {
        updates.push(
          supabaseAdmin
            .from("flight_requests")
            .update({ completion_notified: true, notification_viewed_at: new Date().toISOString() })
            .eq("id", id)
            .eq("requested_by", user.id)
        )
      } else if (type === "hotel") {
        updates.push(
          supabaseAdmin
            .from("hotel_requests")
            .update({ completion_notified: true, notification_viewed_at: new Date().toISOString() })
            .eq("id", id)
            .eq("requested_by", user.id)
        )
      }
    }

    await Promise.all(updates)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[Completion Notifications] Error marking as viewed:", error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
