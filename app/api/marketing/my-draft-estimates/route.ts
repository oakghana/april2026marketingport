import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

// Get draft estimates created by HO marketing staff with approval status
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 })
    }

    const supabaseAdmin = getSupabaseAdminClient()

    // Fetch estimates created by this user with approval status
    // CRITICAL: Only show estimates created by this specific user (prepared_by = userId)
    // Include:
    // - drafts (pending approval)
    // - approved (needs JCR number to be added before sending to accounts)
    // - rejected (needs revision)
    // - pending_approval (awaiting marketing head approval)
    const { data: estimates, error } = await supabaseAdmin
      .from("estimates_table")
      .select(`
        id,
        pest_request_id,
        estimate_number,
        jcr_number,
        status,
        ho_marketing_approval_status,
        ho_marketing_approved_by,
        ho_marketing_approved_at,
        ho_marketing_approval_notes,
        ho_marketing_requires_approval,
        ready_for_accounts,
        discount_percentage,
        commission_percentage,
        total_amount,
        created_at,
        updated_at,
        prepared_by,
        pest_requests!estimates_table_pest_request_id_fkey (
          id,
          request_number,
          service_description,
          status,
          client_name,
          created_at,
          requested_by_user:user_profiles!pest_requests_requested_by_fkey (
            full_name,
            email
          ),
          location:locations!pest_requests_location_id_fkey (
            name
          )
        )
      `)
      .eq("prepared_by", userId)
      .in("status", ["draft", "approved", "pending_approval"])
      .order("created_at", { ascending: false })

    if (error) {
      console.error("[My Draft Estimates] Error fetching estimates:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Fetch approver names if needed
    const approverIds = estimates
      .filter((e: any) => e.ho_marketing_approved_by)
      .map((e: any) => e.ho_marketing_approved_by)
    
    let approvers: any[] = []
    if (approverIds.length > 0) {
      const { data: approverData } = await supabaseAdmin
        .from("user_profiles")
        .select("id, full_name")
        .in("id", approverIds)
      
      approvers = approverData || []
    }

    // Format the data for easier frontend consumption
    const formattedEstimates = estimates.map((estimate: any) => {
      const approver = approvers.find((a: any) => a.id === estimate.ho_marketing_approved_by)
      
      // Determine approval status
      let approvalStatus = estimate.ho_marketing_approval_status || "pending"
      if (estimate.status === "approved" && !estimate.jcr_number) {
        approvalStatus = "approved" // Needs JCR
      }
      
      return {
        id: estimate.id,
        estimateNumber: estimate.estimate_number,
        jcrNumber: estimate.jcr_number,
        pestRequestId: estimate.pest_request_id,
        status: estimate.status,
        approvalStatus: approvalStatus,
        approvedBy: approver?.full_name || null,
        approvedAt: estimate.ho_marketing_approved_at,
        approvalNotes: estimate.ho_marketing_approval_notes,
        requiresApproval: estimate.ho_marketing_requires_approval,
        readyForAccounts: estimate.ready_for_accounts,
        discountPercentage: estimate.discount_percentage,
        commissionPercentage: estimate.commission_percentage,
        totalAmount: estimate.total_amount,
        createdAt: estimate.created_at,
        updatedAt: estimate.updated_at,
        pestRequest: {
          id: estimate.pest_requests?.id,
          requestNumber: estimate.pest_requests?.request_number,
          description: estimate.pest_requests?.service_description,
          clientName: estimate.pest_requests?.client_name,
          status: estimate.pest_requests?.status,
          createdAt: estimate.pest_requests?.created_at,
          requester: estimate.pest_requests?.requested_by_user?.full_name,
          requesterEmail: estimate.pest_requests?.requested_by_user?.email,
          location: estimate.pest_requests?.location?.name
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: formattedEstimates
    })
  } catch (error: any) {
    console.error("[My Draft Estimates] Error:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
