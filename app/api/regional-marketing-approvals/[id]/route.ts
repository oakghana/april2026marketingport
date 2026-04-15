import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()

    // Parse request body
    const body = await request.json()
    const { userId, action, notes, adjusted_discount_rate, adjusted_commission_rate } = body

    if (!userId || !action || !["approve", "reject"].includes(action)) {
      return NextResponse.json(
        { success: false, error: "Missing required fields or invalid action" },
        { status: 400 }
      )
    }

    // Get user profile to verify role and location
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("id, role_id, location_id")
      .eq("id", userId)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ success: false, error: "User profile not found" }, { status: 404 })
    }

    // Load role
    const roleResult = await supabase
      .from("roles")
      .select("name")
      .eq("id", profile.role_id)
      .maybeSingle()

    const roleName = (roleResult?.data as any)?.name || ""
    const normalizedRole = roleName.toLowerCase()

    // Verify user is regional marketing head
    const isRegionalMarketingHead =
      normalizedRole.includes("regional-marketing-head") ||
      (normalizedRole.includes("marketing") && normalizedRole.includes("head"))

    if (!isRegionalMarketingHead) {
      return NextResponse.json({ success: false, error: "Insufficient permissions" }, { status: 403 })
    }

    // Get the estimate
    const { data: estimate, error: estimateError } = await supabase
      .from("pest_control_estimates")
      .select(
        "id, estimate_number, status, created_by, location_id, discount_rate, commission_rate"
      )
      .eq("id", id)
      .single()

    if (estimateError || !estimate) {
      return NextResponse.json({ success: false, error: "Estimate not found" }, { status: 404 })
    }

    // Verify the estimate is from the regional marketing head's location
    if (estimate.location_id !== profile.location_id) {
      return NextResponse.json(
        {
          success: false,
          error: "You can only approve estimates from your location",
        },
        { status: 403 }
      )
    }

    // Prepare update data
    const updateData: any = {
      updated_at: new Date().toISOString(),
      regional_marketing_approval_notes: notes || null,
      regional_marketing_approved_by: userId,
      regional_marketing_approved_at: new Date().toISOString(),
    }

    // Apply any rate adjustments
    if (adjusted_discount_rate !== undefined) {
      updateData.discount_rate = adjusted_discount_rate
    }
    if (adjusted_commission_rate !== undefined) {
      updateData.commission_rate = adjusted_commission_rate
    }

    if (action === "approve") {
      updateData.status = "draft_approved_by_regional_marketing"
      updateData.regional_marketing_approval_status = "approved"
      updateData.workflow_stage = "ready_for_jcr"
    } else {
      // Reject - send back to drafter as draft
      updateData.status = "draft"
      updateData.regional_marketing_approval_status = "rejected"
    }

    // Update the estimate
    const { error: updateError } = await supabase
      .from("pest_control_estimates")
      .update(updateData)
      .eq("id", id)

    if (updateError) {
      console.error("[Regional Marketing Approval] Update error:", updateError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to update estimate: " + updateError.message,
        },
        { status: 500 }
      )
    }

    // Insert into regional_marketing_approvals audit table
    await supabase.from("regional_marketing_approvals").insert({
      estimate_id: parseInt(id),
      approved_by: userId,
      location_id: profile.location_id,
      approval_status: action === "approve" ? "approved" : "rejected",
      approval_comments: notes,
    })

    // Send notification to the drafter
    if (estimate.created_by) {
      const notificationMessage =
        action === "approve"
          ? `Your estimate ${estimate.estimate_number} has been approved by Regional Marketing Head and is ready to add JCR number.`
          : `Your estimate ${estimate.estimate_number} has been rejected. Reason: ${notes || "No reason provided"}. Please review and resubmit.`

      await supabase.from("notifications").insert({
        user_id: estimate.created_by,
        type: action === "approve" ? "estimate_approved" : "estimate_rejected",
        title:
          action === "approve"
            ? "✅ Regional Estimate Approved - Ready for JCR"
            : "❌ Regional Estimate Rejected - Action Required",
        message: notificationMessage,
        link: `/dashboard/pest-control-estimates/${estimate.id}`,
        created_at: new Date().toISOString(),
      })

      // Get drafter's email for email notification
      const { data: drafterProfile } = await supabase
        .from("user_profiles")
        .select("email, full_name")
        .eq("id", estimate.created_by)
        .single()

      if (drafterProfile?.email) {
        try {
          const emailSubject =
            action === "approve"
              ? `✅ Your Regional Estimate ${estimate.estimate_number} Has Been Approved`
              : `⚠️ Your Regional Estimate ${estimate.estimate_number} Needs Revision`

          const emailBody =
            action === "approve"
              ? `
              <h2>Great News! Your Estimate Has Been Approved</h2>
              <p>Dear ${drafterProfile.full_name},</p>
              <p>Your estimate <strong>${estimate.estimate_number}</strong> has been approved by the Regional Marketing Head.</p>
              <p><strong>Next Steps:</strong></p>
              <ol>
                <li>Log in to the QCC Tracker system</li>
                <li>Navigate to your estimate</li>
                <li>Click "Add JCR Number" to finalize the estimate</li>
                <li>Send to Regional Accounts team</li>
              </ol>
              <p><strong>Approval Details:</strong></p>
              <ul>
                <li>Approved by: Regional Marketing Head</li>
                <li>Approved at: ${new Date().toLocaleString()}</li>
                <li>Estimate #: ${estimate.estimate_number}</li>
              </ul>
            `
              : `
              <h2>Estimate Revision Required</h2>
              <p>Dear ${drafterProfile.full_name},</p>
              <p>Your estimate <strong>${estimate.estimate_number}</strong> has been rejected and requires revision.</p>
              <p><strong>Rejection Reason:</strong> ${notes || "No reason provided"}</p>
              <p><strong>Next Steps:</strong></p>
              <ol>
                <li>Review the feedback above</li>
                <li>Log in to the QCC Tracker system</li>
                <li>Navigate to your estimate</li>
                <li>Click "Revise" to make the necessary changes</li>
                <li>Resubmit for regional marketing head approval</li>
              </ol>
            `

          console.log(
            `[Regional Marketing Approval] Email notification prepared for ${drafterProfile.email}`
          )
          console.log(`Subject: ${emailSubject}`)
        } catch (emailError) {
          console.error("[Regional Marketing Approval] Email notification failed:", emailError)
        }
      }
    }

    return NextResponse.json({
      success: true,
      message:
        action === "approve"
          ? `Estimate approved successfully. Ready for JCR addition.`
          : `Estimate rejected and sent back to staff for revision`,
      data: {
        id: estimate.id,
        status: updateData.status,
        action: action,
      },
    })
  } catch (error: any) {
    console.error("[Regional Marketing Approval] Error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 }
    )
  }
}
