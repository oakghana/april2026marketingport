import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params
    const { jcr_number, jcr_added } = await request.json()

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

    // Get user profile to determine role and location
    const { data: profile, error: profileError } = await adminClient
      .from("user_profiles")
      .select(`
        id,
        role_id,
        location_id,
        roles(name),
        locations(name)
      `)
      .eq("id", authUser.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 })
    }

    const userRole = (profile.roles as any)?.name
    const userLocation = (profile.locations as any)?.name
    const userLocationId = profile.location_id

    // Get the estimate to determine which accounts module it should go to
    const { data: estimate, error: estimateError } = await adminClient
      .from("estimates_table")
      .select(`
        id,
        pest_request_id,
        jcr_number,
        discount_percentage,
        commission_rate,
        approval_status,
        approved_at,
        approved_by,
        pest_requests!inner(
          requested_by,
          requester:user_profiles!pest_requests_requested_by_fkey(
            location_id,
            locations(name)
          )
        )
      `)
      .eq("id", resolvedParams.id)
      .single()

    if (estimateError || !estimate) {
      return NextResponse.json({ error: "Estimate not found" }, { status: 404 })
    }

    // Check if estimate requires approval based on discount/commission rates
    const discountPercentage = estimate.discount_percentage || 0
    const commissionRate = estimate.commission_rate || 0
    const requiresApproval = discountPercentage > 11 || commissionRate > 11

    // If approval is required, check if estimate has been approved
    if (requiresApproval) {
      if (!estimate.approval_status || estimate.approval_status !== 'approved') {
        return NextResponse.json({ 
          error: "JCR cannot be added to estimates requiring approval until they are approved by Marketing Head or Regional HOD",
          requires_approval: true,
          current_status: estimate.approval_status || 'pending',
          discount_percentage: discountPercentage,
          commission_rate: commissionRate
        }, { status: 403 })
      }

      // Additional check: ensure approval timestamp exists
      if (!estimate.approved_at) {
        return NextResponse.json({ 
          error: "Invalid approval status. Please contact administrator.",
          requires_approval: true
        }, { status: 403 })
      }
    }

    // Check if JCR has already been added
    if (estimate.jcr_number) {
      return NextResponse.json({ 
        error: "JCR has already been added to this estimate",
        existing_jcr: estimate.jcr_number
      }, { status: 400 })
    }

    // Determine target accounts module based on request location
    const requestLocation = (estimate.pest_requests as any)?.requester?.locations?.name
    const isHeadOfficeRequest = requestLocation?.toLowerCase().includes("head office") || 
                               requestLocation?.toLowerCase().includes("accra")

    let targetAccountsType = isHeadOfficeRequest ? "head-office-accounts" : "regional-accounts"

    // Update the estimate with JCR number and routing information
    const { error: updateError } = await adminClient
      .from("estimates_table")
      .update({
        jcr_number,
        jcr_added: true,
        jcr_added_by: authUser.id,
        jcr_added_at: new Date().toISOString(),
        target_accounts_type: targetAccountsType,
        ready_for_accounts: true
      })
      .eq("id", resolvedParams.id)

    if (updateError) {
      console.error("Error updating estimate with JCR:", updateError)
      return NextResponse.json({ error: "Failed to add JCR to estimate" }, { status: 500 })
    }

    // Create notification for appropriate accounts team
    const notificationMessage = `Estimate ready for invoice generation:
• JCR: ${jcr_number}
• Location: ${requestLocation}
• Routed to: ${targetAccountsType.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
Click to view pending estimates and generate invoice.`
    
    // Find accounts users for the appropriate module
    const accountsRole = isHeadOfficeRequest ? "accounts" : "regional-accounts"
    const { data: accountsUsers } = await adminClient
      .from("user_profiles")
      .select("id")
      .eq("roles.name", accountsRole)
      .eq("is_active", true)

    if (accountsUsers && accountsUsers.length > 0) {
      const notifications = accountsUsers.map(user => ({
        user_id: user.id,
        title: "📋 Estimate Ready for Invoice Generation",
        message: notificationMessage,
        type: "estimate_ready_for_invoice",
        reference_id: resolvedParams.id,
        reference_type: "estimate",
        action_url: "/dashboard/invoices/pending",
        created_at: new Date().toISOString()
      }))

      await adminClient.from("notifications").insert(notifications)
    }

    return NextResponse.json({
      success: true,
      message: `JCR ${jcr_number} added successfully. Estimate routed to ${targetAccountsType}.`,
      target_accounts_type: targetAccountsType
    })

  } catch (error: any) {
    console.error("Error adding JCR to estimate:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
