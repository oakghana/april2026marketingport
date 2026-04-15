import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params
    const { action, comments } = await request.json()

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

    // Verify HOD role and get location
    const { data: profile } = await adminClient
      .from("user_profiles")
      .select("roles(name), location_id")
      .eq("id", authUser.id)
      .single()

    if ((profile?.roles as any)?.name !== "hod") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    let updates: any = {
      regional_hod_approved: action === 'approve',
      regional_hod_approval_date: new Date().toISOString(),
      regional_hod_approved_by: authUser.id,
      regional_hod_comments: comments
    }

    if (action === 'approve') {
      // Regional HOD approves team assignment → Team can start work and create estimates
      updates.status = 'team-approved'
      updates.awaiting_regional_hod_approval = false
      updates.team_can_start_work = true
      updates.ready_for_regional_estimates = true
    } else {
      // Rejected - goes back to regional marketing for reassignment
      updates.status = 'hod-rejected'
      updates.awaiting_regional_hod_approval = false
      updates.returned_to_regional_marketing = true
    }

    const { error } = await adminClient
      .from("pest_requests")
      .update(updates)
      .eq("id", resolvedParams.id)

    if (error) throw error

    // Get the request to find assigned team member and regional marketing
    const { data: request } = await adminClient
      .from("pest_requests")
      .select(`
        assigned_team_member,
        regional_processed_by
      `)
      .eq("id", resolvedParams.id)
      .single()

    // Create notifications
    if (action === 'approve' && request) {
      // Notify assigned team member they can start work
      if (request.assigned_team_member) {
        await adminClient.from("notifications").insert([{
          user_id: request.assigned_team_member,
          title: "Team Assignment Approved - Start Work",
          message: `Regional HOD approved your assignment for pest request ${resolvedParams.id}. You can now start work and create estimates.`,
          type: "team_approved_start_work",
          reference_id: resolvedParams.id,
          reference_type: "pest",
          created_at: new Date().toISOString()
        }])
      }

      // Notify regional marketing about approval
      if (request.regional_processed_by) {
        await adminClient.from("notifications").insert([{
          user_id: request.regional_processed_by,
          title: "Team Assignment Approved",
          message: `Regional HOD approved team assignment for pest request ${resolvedParams.id}`,
          type: "team_assignment_approved",
          reference_id: resolvedParams.id,
          reference_type: "pest",
          created_at: new Date().toISOString()
        }])
      }
    } else if (action === 'reject' && request?.regional_processed_by) {
      // Notify regional marketing about rejection
      await adminClient.from("notifications").insert([{
        user_id: request.regional_processed_by,
        title: "Team Assignment Rejected",
        message: `Regional HOD rejected team assignment for pest request ${resolvedParams.id}. Please reassign team member.`,
        type: "team_assignment_rejected",
        reference_id: resolvedParams.id,
        reference_type: "pest",
        created_at: new Date().toISOString()
      }])
    }

    return NextResponse.json({
      success: true,
      message: `Team assignment ${action === 'approve' ? 'approved' : 'rejected'} successfully`,
      next_step: action === 'approve' ? 'Team can start work and create estimates' : 'Returned to Regional Marketing for reassignment'
    })

  } catch (error: any) {
    console.error("Error processing regional HOD approval:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
