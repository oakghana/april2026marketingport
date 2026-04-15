import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params
    const { action, comments, assign_to_team } = await request.json()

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

    // Verify marketing head role
    const { data: profile } = await adminClient
      .from("user_profiles")
      .select("roles(name)")
      .eq("id", authUser.id)
      .single()

    if ((profile?.roles as any)?.name !== "marketing-head") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Parse request ID
    const [type, rawId] = resolvedParams.id.includes(':') 
      ? resolvedParams.id.split(':')
      : ['pest', resolvedParams.id]

    let table: string
    switch (type) {
      case 'pest':
        table = 'pest_requests'
        break
      case 'meeting':
        table = 'meeting_requests'
        break
      case 'card':
        table = 'card_requests'
        break
      default:
        return NextResponse.json({ error: "Invalid request type" }, { status: 400 })
    }

    let updates: any = {
      marketing_processed_by_head: true,
      marketing_processed_date: new Date().toISOString(),
      marketing_processed_by: authUser.id,
      marketing_comments: comments
    }

    if (action === 'approve_and_send_to_director') {
      // Process and send to Director for final approval
      updates.status = 'pending-director'
      updates.awaiting_director_approval = true
      updates.awaiting_marketing_approval = false
      
      if (assign_to_team) {
        updates.assigned_team_member = assign_to_team
      }
    } else if (action === 'reject') {
      updates.status = 'rejected'
      updates.rejection_reason = comments
      updates.awaiting_marketing_approval = false
    } else if (action === 'assign_to_team') {
      // Assign to team member but keep in marketing for now
      updates.assigned_team_member = assign_to_team
      updates.status = 'assigned'
    }

    const { error } = await adminClient.from(table).update(updates).eq("id", rawId)
    if (error) throw error

    // Create notifications
    if (action === 'approve_and_send_to_director') {
      // Notify Director
      const { data: directors } = await adminClient
        .from("user_profiles")
        .select("id")
        .eq("roles.name", "director")
        .eq("is_active", true)

      if (directors && directors.length > 0) {
        const notifications = directors.map(director => ({
          user_id: director.id,
          title: `${type.charAt(0).toUpperCase() + type.slice(1)} Request Ready for Director Approval`,
          message: `Marketing Head processed ${type} request ${rawId} and sent for director approval`,
          type: "marketing_to_director",
          reference_id: rawId,
          reference_type: type,
          created_at: new Date().toISOString()
        }))

        await adminClient.from("notifications").insert(notifications)
      }
    } else if (action === 'assign_to_team' && assign_to_team) {
      // Notify assigned team member
      const notification = {
        user_id: assign_to_team,
        title: `${type.charAt(0).toUpperCase() + type.slice(1)} Request Assigned`,
        message: `You have been assigned ${type} request ${rawId} by Marketing Head`,
        type: "team_assignment",
        reference_id: rawId,
        reference_type: type,
        created_at: new Date().toISOString()
      }

      await adminClient.from("notifications").insert([notification])
    }

    return NextResponse.json({
      success: true,
      message: `Request ${action.replace('_', ' ')} successfully`,
      next_step: action === 'approve_and_send_to_director' ? 'Director Approval' : 
                 action === 'assign_to_team' ? 'Team Assignment' : 'Rejected'
    })

  } catch (error: any) {
    console.error("Error processing marketing head action:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
