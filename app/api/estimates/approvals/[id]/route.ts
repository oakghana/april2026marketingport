import { NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()
    
    // Get current user
    const { data: { user }, error: userError } = await sessionSupabase.auth.getUser()
    if (userError || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile to check role and location
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("id, role_id, location_id")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ success: false, error: "Profile not found" }, { status: 404 })
    }

    // Load role and location
    const [roleResult, locationResult] = await Promise.all([
      profile.role_id
        ? supabase.from("roles").select("name").eq("id", profile.role_id).maybeSingle()
        : Promise.resolve({ data: null }),
      profile.location_id
        ? supabase.from("locations").select("type").eq("id", profile.location_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ])

    const roleName = (roleResult?.data as any)?.name || ""
    const locationType = (locationResult?.data as any)?.type || ""
    const normalizedRole = roleName.toLowerCase().replace(/[^a-z0-9]+/g, "-")
    const normalizedLocationType = locationType.toLowerCase().replace(/\s+/g, "-")

    // Check permissions - allow marketing heads at head office and directors
    const isMarketingHead = 
      normalizedRole === "marketing-head-office" || 
      normalizedRole === "marketing-head" ||
      normalizedRole === "head-office-marketing-head" ||
      (normalizedRole.includes("marketing") && normalizedRole.includes("head"))
    const isHeadOffice = normalizedLocationType.includes("head") && normalizedLocationType.includes("office")
    const isDirector = normalizedRole.includes("director") || normalizedRole === "admin"
    
    // Allow approval if: Director, OR Marketing Head (regardless of location), OR Marketing Head at Head Office
    const canApprove = isDirector || isMarketingHead || (isMarketingHead && isHeadOffice)

    if (!canApprove) {
      return NextResponse.json({ success: false, error: "Insufficient permissions" }, { status: 403 })
    }

    // Parse request body
    const body = await request.json()
    const { action, notes } = body

    if (!action || !["approve", "reject"].includes(action)) {
      return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 })
    }

    // Get the estimate
    const { data: estimate, error: estimateError } = await supabase
      .from("estimates_table")
      .select("id, estimate_number, status, prepared_by, ho_marketing_requires_approval")
      .eq("id", id)
      .single()

    if (estimateError || !estimate) {
      return NextResponse.json({ 
        success: false, 
        error: "Estimate not found" 
      }, { status: 404 })
    }

    // Prepare update data
    const updateData: any = {
      updated_at: new Date().toISOString(),
      ho_marketing_approval_notes: notes || null,
      ho_marketing_approved_by: user.id,
      ho_marketing_approved_at: new Date().toISOString(),
    }

    if (action === "approve") {
      updateData.status = "approved"
      updateData.ho_marketing_approval_status = "approved"
    } else {
      // Reject - send back to drafter as draft
      updateData.status = "draft"
      updateData.ho_marketing_approval_status = "rejected"
    }

    // Update the estimate
    const { error: updateError } = await supabase
      .from("estimates_table")
      .update(updateData)
      .eq("id", id)

    if (updateError) {
      console.error("[Estimate Approval] Update error:", updateError)
      return NextResponse.json({ 
        success: false, 
        error: "Failed to update estimate: " + updateError.message 
      }, { status: 500 })
    }

    // Send notification to the drafter
    if (estimate.prepared_by) {
      const notificationMessage = action === "approve"
        ? `Your estimate ${estimate.estimate_number} has been approved and is ready to be sent to accounts. Please add JCR number to finalize.`
        : `Your estimate ${estimate.estimate_number} has been rejected. Reason: ${notes || "No reason provided"}. Please review and resubmit.`

      await supabase.from("notifications").insert({
        user_id: estimate.prepared_by,
        type: action === "approve" ? "estimate_approved" : "estimate_rejected",
        title: action === "approve" ? "✅ Estimate Approved - Add JCR Required" : "❌ Estimate Rejected - Action Required",
        message: notificationMessage,
        link: action === "approve" 
          ? `/dashboard/estimates/generate?estimateId=${estimate.id}`
          : `/dashboard/estimates/view/${estimate.id}`,
        created_at: new Date().toISOString(),
      })

      // Get drafter's email for email notification
      const { data: drafterProfile } = await supabase
        .from("user_profiles")
        .select("email, full_name")
        .eq("id", estimate.prepared_by)
        .single()

      if (drafterProfile?.email) {
        // Send email notification (optional - implement if email service is available)
        try {
          const emailSubject = action === "approve" 
            ? `✅ Your Estimate ${estimate.estimate_number} Has Been Approved`
            : `⚠️ Your Estimate ${estimate.estimate_number} Needs Revision`
          
          const emailBody = action === "approve"
            ? `
              <h2>Great News! Your Estimate Has Been Approved</h2>
              <p>Dear ${drafterProfile.full_name},</p>
              <p>Your estimate <strong>${estimate.estimate_number}</strong> has been approved by the Marketing Head.</p>
              <p><strong>Next Steps:</strong></p>
              <ol>
                <li>Log in to the QCC Tracker system</li>
                <li>Navigate to your "My Draft Estimates" tab</li>
                <li>Click "Add JCR Now" for this estimate</li>
                <li>Enter the JCR number and finalize to send to Accounts</li>
              </ol>
              <p><a href="${process.env.NEXT_PUBLIC_BASE_URL}/dashboard/pest-requests?tab=estimates" style="background: #16a34a; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View My Estimates</a></p>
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
                <li>Navigate to your "My Draft Estimates" tab</li>
                <li>Click "Revise" to make the necessary changes</li>
                <li>Resubmit for approval</li>
              </ol>
              <p><a href="${process.env.NEXT_PUBLIC_BASE_URL}/dashboard/pest-requests?tab=estimates" style="background: #dc2626; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View My Estimates</a></p>
            `

          // Note: Add email sending logic here if you have an email service configured
          console.log(`[Estimate Approval] Email notification prepared for ${drafterProfile.email}`)
          console.log(`Subject: ${emailSubject}`)
        } catch (emailError) {
          console.error("[Estimate Approval] Email notification failed:", emailError)
          // Don't fail the whole operation if email fails
        }
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: action === "approve" 
        ? `Estimate approved successfully`
        : `Estimate rejected and sent back to drafter for revision`,
      data: {
        id: estimate.id,
        status: updateData.status,
        action: action,
      }
    })

  } catch (error: any) {
    console.error("[Estimate Approval] Error:", error)
    return NextResponse.json({ 
      success: false, 
      error: error.message || "Internal server error" 
    }, { status: 500 })
  }
}
