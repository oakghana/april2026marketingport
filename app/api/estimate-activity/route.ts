import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { createClient } from "@/lib/supabase/server"

// GET: Check who is currently working on an estimate
export async function GET(request: NextRequest) {
  try {
    const adminSupabase = getSupabaseAdminClient()
    const userSupabase = await createClient()

    const {
      data: { user },
    } = await userSupabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const estimateId = searchParams.get("estimate_id")

    if (!estimateId) {
      return NextResponse.json({ error: "estimate_id is required" }, { status: 400 })
    }

    // Clean up stale activities first (older than 30 minutes)
    await adminSupabase.rpc("cleanup_stale_estimate_activities")

    // Get active users working on this estimate
    const { data: activities, error } = await adminSupabase
      .from("estimate_activity")
      .select("*")
      .eq("estimate_id", estimateId)
      .is("ended_at", null)
      .order("started_at", { ascending: false })

    if (error) {
      console.error("[Estimate Activity] Error fetching activities:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Filter out current user from the list (they know they're working on it)
    const otherUsers = activities?.filter(a => a.user_id !== user.id) || []

    return NextResponse.json({
      success: true,
      active_users: otherUsers,
      is_being_worked_on: otherUsers.length > 0,
      current_user_activity: activities?.find(a => a.user_id === user.id)
    })
  } catch (error: any) {
    console.error("[Estimate Activity GET] Error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST: Start tracking activity on an estimate
export async function POST(request: NextRequest) {
  try {
    const adminSupabase = getSupabaseAdminClient()
    const userSupabase = await createClient()

    const {
      data: { user },
    } = await userSupabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { estimate_id, activity_type } = body

    if (!estimate_id || !activity_type) {
      return NextResponse.json(
        { error: "estimate_id and activity_type are required" },
        { status: 400 }
      )
    }

    // Get user profile
    const { data: profile } = await adminSupabase
      .from("user_profiles")
      .select("full_name, email")
      .eq("id", user.id)
      .single()

    if (!profile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    // Insert or update activity (upsert)
    const { data: activity, error } = await adminSupabase
      .from("estimate_activity")
      .upsert(
        {
          estimate_id,
          user_id: user.id,
          user_name: profile.full_name,
          user_email: user.email || profile.email,
          activity_type,
          last_active_at: new Date().toISOString(),
        },
        {
          onConflict: "estimate_id,user_id,activity_type",
          ignoreDuplicates: false,
        }
      )
      .select()
      .single()

    if (error) {
      console.error("[Estimate Activity] Error tracking activity:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      activity,
    })
  } catch (error: any) {
    console.error("[Estimate Activity POST] Error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// PATCH: Update activity heartbeat (keep-alive)
export async function PATCH(request: NextRequest) {
  try {
    const adminSupabase = getSupabaseAdminClient()
    const userSupabase = await createClient()

    const {
      data: { user },
    } = await userSupabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { estimate_id, activity_type } = body

    if (!estimate_id || !activity_type) {
      return NextResponse.json(
        { error: "estimate_id and activity_type are required" },
        { status: 400 }
      )
    }

    // Update last_active_at timestamp
    const { error } = await adminSupabase
      .from("estimate_activity")
      .update({ last_active_at: new Date().toISOString() })
      .eq("estimate_id", estimate_id)
      .eq("user_id", user.id)
      .eq("activity_type", activity_type)
      .is("ended_at", null)

    if (error) {
      console.error("[Estimate Activity] Error updating heartbeat:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[Estimate Activity PATCH] Error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE: End activity tracking
export async function DELETE(request: NextRequest) {
  try {
    const adminSupabase = getSupabaseAdminClient()
    const userSupabase = await createClient()

    const {
      data: { user },
    } = await userSupabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const estimateId = searchParams.get("estimate_id")
    const activityType = searchParams.get("activity_type")

    if (!estimateId || !activityType) {
      return NextResponse.json(
        { error: "estimate_id and activity_type are required" },
        { status: 400 }
      )
    }

    // Mark activity as ended
    const { error } = await adminSupabase
      .from("estimate_activity")
      .update({ ended_at: new Date().toISOString() })
      .eq("estimate_id", estimateId)
      .eq("user_id", user.id)
      .eq("activity_type", activityType)
      .is("ended_at", null)

    if (error) {
      console.error("[Estimate Activity] Error ending activity:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[Estimate Activity DELETE] Error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
