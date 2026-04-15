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

    // Verify director role
    const { data: profile } = await adminClient
      .from("user_profiles")
      .select("roles(name)")
      .eq("id", authUser.id)
      .single()

    if ((profile?.roles as any)?.name !== "director") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Parse request ID to determine type and table
    const [type, rawId] = resolvedParams.id.includes(':') 
      ? resolvedParams.id.split(':')
      : ['pest', resolvedParams.id]

    let table: string
    let nextStep: string = ""

    switch (type) {
      case 'flight':
        table = 'flight_requests'
        nextStep = action === 'approve' ? 'Back to Marketing Head for execution' : 'Rejected'
        break
      case 'hotel':
        table = 'hotel_requests'
        nextStep = action === 'approve' ? 'Back to Marketing Head for execution' : 'Rejected'
        break
      case 'pest':
        table = 'pest_requests'
        nextStep = action === 'approve' ? 'Moved to Head Office Marketing Estimates' : 'Rejected'
        break
      case 'meeting':
        table = 'meeting_requests'
        nextStep = action === 'approve' ? 'Back to Marketing Head for execution' : 'Rejected'
        break
      case 'card':
        table = 'card_requests'
        nextStep = action === 'approve' ? 'Back to Marketing Head for execution' : 'Rejected'
        break
      default:
        return NextResponse.json({ error: "Invalid request type" }, { status: 400 })
    }

    let updates: any = {
      director_approved: action === 'approve',
      director_approval_date: new Date().toISOString(),
      director_approved_by: authUser.id,
      director_comments: comments
    }

    if (action === 'approve') {
      if (type === 'pest') {
        // Pest requests → Head Office Marketing Estimates section
        updates.status = 'director-approved'
        updates.ready_for_estimates = true
        updates.assigned_to_estimates = true
      } else if (['flight', 'hotel'].includes(type)) {
        // Flight/Hotel → Back to Marketing Head for execution
        updates.status = 'director-approved'
        updates.returned_to_marketing = true
      } else {
        // Other requests → Back to Marketing Head
        updates.status = 'director-approved'
        updates.returned_to_marketing = true
      }
    } else {
      updates.status = 'rejected'
      updates.rejection_reason = comments
    }

    const { error } = await adminClient.from(table).update(updates).eq("id", rawId)
    if (error) throw error

    // Create notifications based on approval outcome
    if (action === 'approve') {
      let notificationMessage: string
      let targetRole: string

      if (type === 'pest') {
        notificationMessage = `Director approved pest request ${rawId} - ready for estimates`
        targetRole = "marketing-head" // Head office marketing for estimates
      } else {
        notificationMessage = `Director approved ${type} request ${rawId} - ready for execution`
        targetRole = "marketing-head" // Back to marketing head for execution
      }

      // Find marketing head users
      const { data: targetUsers } = await adminClient
        .from("user_profiles")
        .select("id")
        .eq("roles.name", targetRole)
        .eq("is_active", true)

      if (targetUsers && targetUsers.length > 0) {
        const notifications = targetUsers.map(targetUser => ({
          user_id: targetUser.id,
          title: `Director Approved ${type.charAt(0).toUpperCase() + type.slice(1)} Request`,
          message: notificationMessage,
          type: "director_approval",
          reference_id: rawId,
          reference_type: type,
          created_at: new Date().toISOString()
        }))

        await adminClient.from("notifications").insert(notifications)
      }
    }

    return NextResponse.json({
      success: true,
      message: `Request ${action === 'approve' ? 'approved' : 'rejected'} successfully`,
      next_step: nextStep
    })

  } catch (error: any) {
    console.error("Error processing director approval:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
