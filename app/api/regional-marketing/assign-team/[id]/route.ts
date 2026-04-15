import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params
    const { action, team_member_id, comments } = await request.json()

    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
            } catch {}
          },
        },
      },
    )

    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const adminClient = getSupabaseAdminClient()

    // Verify regional marketing role
    const { data: profile } = await adminClient
      .from("user_profiles")
      .select("roles(name), location_id")
      .eq("id", authUser.id)
      .single()

    if ((profile?.roles as any)?.name !== "regional-marketing") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const userLocationId = profile.location_id

    let updates: any = {
      regional_processed_by: authUser.id,
      regional_processed_date: new Date().toISOString(),
      regional_comments: comments
    }

    if (action === 'assign_team') {
      // Regional marketing assigns team to pest service
      updates.assigned_team_member = team_member_id
      updates.team_assigned_date = new Date().toISOString()
      updates.status = 'team-assigned'
      updates.next_approval_level = 'regional-hod' // Must go to regional HOD for approval before estimates
      updates.awaiting_regional_hod_approval = true
    }

    const { error } = await adminClient
      .from("pest_requests")
      .update(updates)
      .eq("id", resolvedParams.id)

    if (error) throw error

    // Create notifications
    if (action === 'assign_team') {
      // Notify assigned team member
      await adminClient.from("notifications").insert([{
        user_id: team_member_id,
        title: "Pest Service Assignment",
        message: `You have been assigned to pest control request ${resolvedParams.id}`,
        type: "team_assignment",
        reference_id: resolvedParams.id,
        reference_type: "pest",
        created_at: new Date().toISOString()
      }])

      // Notify Regional HOD
      const { data: regionalHods } = await adminClient
        .from("user_profiles")
        .select("id")
        .eq("roles.name", "hod")
        .eq("location_id", userLocationId)
        .eq("is_active", true)

      if (regionalHods && regionalHods.length > 0) {
        const hodNotifications = regionalHods.map(hod => ({
          user_id: hod.id,
          title: "Pest Request Team Assigned - Awaiting Approval",
          message: `Regional marketing assigned team for pest request ${resolvedParams.id}. Please review for approval.`,
          type: "team_assigned_hod_review",
          reference_id: resolvedParams.id,
          reference_type: "pest",
          created_at: new Date().toISOString()
        }))

        await adminClient.from("notifications").insert(hodNotifications)
      }
    }

    return NextResponse.json({
      success: true,
      message: "Team assigned successfully",
      next_step: "Awaiting Regional HOD Approval"
    })

  } catch (error: any) {
    console.error("Error processing regional marketing assignment:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
