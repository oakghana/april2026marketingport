import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { ClientPortalNotificationService } from "@/lib/client-portal-automation"

export const dynamic = "force-dynamic"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params
    const { action, comments, adjusted_discount_percentage, adjusted_commission_rate } = await request.json()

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

    // Verify HOD role
    const { data: profile } = await adminClient
      .from("user_profiles")
      .select("roles(name), location_id")
      .eq("id", authUser.id)
      .single()

    if ((profile?.roles as any)?.name !== "hod") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Get the estimate to check current rates
    const { data: estimate } = await adminClient
      .from("pest_control_estimates")
      .select("discount_percentage, commission_rate")
      .eq("id", resolvedParams.id)
      .single()

    if (!estimate) {
      return NextResponse.json({ error: "Estimate not found" }, { status: 404 })
    }

    // Determine if director approval is needed
    const finalDiscount = adjusted_discount_percentage ?? estimate.discount_percentage
    const finalCommission = adjusted_commission_rate ?? estimate.commission_rate
    const totalRate = finalDiscount + finalCommission
    const requiresDirectorApproval = totalRate > 10

    let updates: any = {
      regional_hod_estimate_approved: action === 'approve',
      regional_hod_estimate_approval_date: new Date().toISOString(),
      regional_hod_estimate_approved_by: authUser.id,
      regional_hod_estimate_comments: comments,
      sent_to_regional_hod: false
    }

    // Apply any rate adjustments
    if (adjusted_discount_percentage !== undefined) {
      updates.discount_percentage = adjusted_discount_percentage
    }
    if (adjusted_commission_rate !== undefined) {
      updates.commission_rate = adjusted_commission_rate
    }

    if (action === 'approve') {
      if (requiresDirectorApproval) {
        // Send to Director for discount/commission approval
        updates.status = 'awaiting_director_discount_approval'
        updates.awaiting_director_discount_approval = true
        updates.requires_discount_approval = true
      } else {
        // Approved - can proceed to accounts
        updates.status = 'regional_hod_approved'
        updates.ready_for_regional_accounts = true
        updates.approved_date = new Date().toISOString()
        updates.approved_by = authUser.id
      }
    } else {
      // Rejected - goes back to regional marketing
      updates.status = 'regional_hod_rejected'
      updates.returned_to_regional_marketing = true
    }

    const { error } = await adminClient
      .from("pest_control_estimates")
      .update(updates)
      .eq("id", resolvedParams.id)

    if (error) throw error

    // Get the estimate details for notifications
    const { data: estimateDetails } = await adminClient
      .from("pest_control_estimates")
      .select(`
        jcr_number,
        created_by,
        pest_request_id,
        client_name,
        client_email,
        business_name
      `)
      .eq("id", resolvedParams.id)
      .single()

    // Create notifications
    if (action === 'approve') {
      if (requiresDirectorApproval) {
        // Notify directors about discount approval needed
        const { data: directors } = await adminClient
          .from("user_profiles")
          .select("id")
          .eq("role_id", (await adminClient.from("roles").select("id").eq("name", "director").single()).data?.id)

        if (directors) {
          for (const director of directors) {
            await adminClient.from("notifications").insert([{
              user_id: director.id,
              title: "Regional Estimate Needs Discount Approval",
              message: `Regional estimate JCR ${estimateDetails?.jcr_number} requires director approval for ${totalRate}% combined discount/commission rate.`,
              type: "regional_estimate_director_approval",
              reference_id: resolvedParams.id,
              reference_type: "estimate",
              created_at: new Date().toISOString()
            }])
          }
        }
      } else {
        // Notify regional accounts about ready estimate
        const { data: regionalAccounts } = await adminClient
          .from("user_profiles")
          .select("id")
          .eq("role_id", (await adminClient.from("roles").select("id").eq("name", "regional-accounts").single()).data?.id)
          .eq("location_id", profile?.location_id)

        if (regionalAccounts) {
          for (const account of regionalAccounts) {
            await adminClient.from("notifications").insert([{
              user_id: account.id,
              title: "Estimate Approved - Ready for Processing",
              message: `Regional HOD approved estimate JCR ${estimateDetails?.jcr_number}. Ready for invoice generation.`,
              type: "estimate_ready_for_accounts",
              reference_id: resolvedParams.id,
              reference_type: "estimate",
              created_at: new Date().toISOString()
            }])
          }
        }

        // 🎯 AUTO-SEND PDF TO CLIENT PORTAL
        if (estimateDetails?.client_email && estimateDetails?.client_name) {
          try {
            await ClientPortalNotificationService.sendEstimateNotification(
              resolvedParams.id,
              {
                client_email: estimateDetails.client_email,
                client_name: estimateDetails.client_name,
                business_name: estimateDetails.business_name,
                created_by: authUser.id
              }
            )
            console.log(`✅ Client portal PDF sent for estimate ${estimateDetails.jcr_number}`)
          } catch (pdfError) {
            console.error(`❌ Failed to send client portal PDF for estimate ${estimateDetails.jcr_number}:`, pdfError)
            // Don't fail the approval process if PDF generation fails
          }
        }
      }

      // Notify the creator
      if (estimateDetails?.created_by) {
        await adminClient.from("notifications").insert([{
          user_id: estimateDetails.created_by,
          title: requiresDirectorApproval ? "Estimate Sent for Director Approval" : "Estimate Approved",
          message: requiresDirectorApproval 
            ? `Your estimate JCR ${estimateDetails.jcr_number} has been sent to Director for discount/commission approval.`
            : `Regional HOD approved your estimate JCR ${estimateDetails.jcr_number}.`,
          type: requiresDirectorApproval ? "estimate_director_approval_needed" : "estimate_approved",
          reference_id: resolvedParams.id,
          reference_type: "estimate",
          created_at: new Date().toISOString()
        }])
      }
    } else {
      // Notify creator of rejection
      if (estimateDetails?.created_by) {
        await adminClient.from("notifications").insert([{
          user_id: estimateDetails.created_by,
          title: "Estimate Rejected",
          message: `Regional HOD rejected estimate JCR ${estimateDetails.jcr_number}. Please review and resubmit.`,
          type: "estimate_rejected",
          reference_id: resolvedParams.id,
          reference_type: "estimate",
          created_at: new Date().toISOString()
        }])
      }
    }

    return NextResponse.json({
      success: true,
      message: action === 'approve' 
        ? (requiresDirectorApproval 
            ? 'Estimate sent to Director for discount/commission approval'
            : 'Estimate approved successfully'
          )
        : 'Estimate rejected successfully',
      next_step: action === 'approve'
        ? (requiresDirectorApproval
            ? 'Awaiting Director approval for discount rates'
            : 'Ready for Regional Accounts processing'
          )
        : 'Returned to Regional Marketing for revision'
    })

  } catch (error: any) {
    console.error("Error processing regional HOD estimate approval:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
