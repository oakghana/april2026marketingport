import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params
    const { action, comments, approved_discount_percentage, approved_commission_rate } = await request.json()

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

    // Verify Director role
    const { data: profile } = await adminClient
      .from("user_profiles")
      .select("roles(name)")
      .eq("id", authUser.id)
      .single()

    if ((profile?.roles as any)?.name !== "director") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    let updates: any = {
      director_discount_approved: action === 'approve',
      director_discount_approval_date: new Date().toISOString(),
      director_discount_approved_by: authUser.id,
      director_discount_comments: comments,
      awaiting_director_discount_approval: false
    }

    // Apply approved rates if approving
    if (action === 'approve') {
      if (approved_discount_percentage !== undefined) {
        updates.discount_percentage = approved_discount_percentage
      }
      if (approved_commission_rate !== undefined) {
        updates.commission_rate = approved_commission_rate
      }
      
      // Approved - send back to Regional HOD with approved rates
      updates.status = 'director_discount_approved'
      updates.returned_to_regional_hod_with_approved_rates = true
    } else {
      // Rejected - send back to Regional HOD for revision
      updates.status = 'director_discount_rejected'
      updates.returned_to_regional_hod_rejected = true
    }

    const { error } = await adminClient
      .from("pest_control_estimates")
      .update(updates)
      .eq("id", resolvedParams.id)

    if (error) throw error

    // Get estimate details for notifications
    const { data: estimateDetails } = await adminClient
      .from("pest_control_estimates")
      .select(`
        jcr_number,
        pest_request_id,
        regional_hod_estimate_approved_by
      `)
      .eq("id", resolvedParams.id)
      .single()

    // Get the regional HOD who needs to be notified
    if (estimateDetails?.regional_hod_estimate_approved_by) {
      if (action === 'approve') {
        await adminClient.from("notifications").insert([{
          user_id: estimateDetails.regional_hod_estimate_approved_by,
          title: "Director Approved Discount Rates",
          message: `Director approved the discount rates for estimate JCR ${estimateDetails.jcr_number}. You can now finalize the estimate for Regional Accounts.`,
          type: "director_discount_approved",
          reference_id: resolvedParams.id,
          reference_type: "estimate",
          created_at: new Date().toISOString()
        }])
      } else {
        await adminClient.from("notifications").insert([{
          user_id: estimateDetails.regional_hod_estimate_approved_by,
          title: "Director Rejected Discount Rates",
          message: `Director rejected the discount rates for estimate JCR ${estimateDetails.jcr_number}. Please review and resubmit with revised rates.`,
          type: "director_discount_rejected",
          reference_id: resolvedParams.id,
          reference_type: "estimate",
          created_at: new Date().toISOString()
        }])
      }
    }

    return NextResponse.json({
      success: true,
      message: action === 'approve'
        ? 'Discount rates approved and sent back to Regional HOD'
        : 'Discount rates rejected and sent back to Regional HOD for revision',
      next_step: action === 'approve'
        ? 'Regional HOD can now finalize estimate for Regional Accounts'
        : 'Regional HOD needs to revise and resubmit discount rates'
    })

  } catch (error: any) {
    console.error("Error processing director discount approval:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
