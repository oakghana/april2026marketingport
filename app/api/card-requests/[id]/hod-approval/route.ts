import { NextResponse } from "next/server"
import { getSupabaseAdminClient, createClient } from "@/lib/supabase/server"
import { sendEmail, getHODApprovalEmailHTML, getHODRejectionEmailHTML } from "@/lib/email-service"

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { action, comments, hod_id } = body

    if (!action || !["approve", "reject"].includes(action)) {
      return NextResponse.json(
        { success: false, error: "Invalid action" },
        { status: 400 }
      )
    }

    if (action === "reject" && !comments) {
      return NextResponse.json(
        { success: false, error: "Comments required for rejection" },
        { status: 400 }
      )
    }

    const supabase = getSupabaseAdminClient()
    
    // Get authenticated user for HOD details
    const sessionSupabase = await createClient()
    const { data: { user: authUser } } = await sessionSupabase.auth.getUser()

    // Fetch existing request with requester details
    const { data: existingRequest, error: fetchError } = await supabase
      .from("card_requests")
      .select(`
        *,
        requested_by_user:user_profiles!card_requests_requested_by_fkey(
          full_name,
          email
        )
      `)
      .eq("id", id)
      .single()

    if (fetchError || !existingRequest) {
      return NextResponse.json(
        { success: false, error: "Card request not found" },
        { status: 404 }
      )
    }

    // Get HOD details
    let hodDetails: any = null
    if (authUser?.id) {
      const { data: hodProfile } = await supabase
        .from("user_profiles")
        .select(`
          full_name,
          departments!user_profiles_department_id_fkey(department_name)
        `)
        .eq("id", authUser.id)
        .single()
      
      hodDetails = hodProfile
    }

    const updateData: any = {
      hod_approved: action === "approve",
      hod_approval_date: new Date().toISOString(),
      hod_comments: comments || null,
      hod_id: hod_id || authUser?.id || null,
      request_status: action === "approve" ? "hod_approved" : "hod_rejected"
    }

    if (action === "reject") {
      updateData.status = "rejected"
    }

    const { data, error } = await supabase
      .from("card_requests")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("[HOD Approval] Error updating card request:", error)
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      )
    }

    // Send email notification
    if (existingRequest.requested_by_user?.email) {
      try {
        const requesterEmail = existingRequest.requested_by_user.email
        const requesterName = existingRequest.requested_by_user.full_name || "Staff Member"
        const hodName = hodDetails?.full_name || "Head of Department"
        const departmentName = (hodDetails?.departments as any)?.department_name || "Your Department"

        if (action === "approve") {
          const emailHTML = getHODApprovalEmailHTML({
            staffName: requesterName,
            requestType: "Card",
            requestId: id,
            hodName: hodName,
            department: departmentName,
            approvalDate: new Date().toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })
          })

          await sendEmail({
            to: requesterEmail,
            subject: `✅ Your Business Card Request #${id} Has Been Approved`,
            html: emailHTML
          })

          console.log(`[Card Request] Approval email sent to ${requesterEmail}`)
        } else {
          const emailHTML = getHODRejectionEmailHTML({
            staffName: requesterName,
            requestType: "Card",
            requestId: id,
            hodName: hodName,
            department: departmentName,
            rejectionDate: new Date().toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            }),
            reason: comments || "No reason provided"
          })

          await sendEmail({
            to: requesterEmail,
            subject: `❌ Your Business Card Request #${id} Was Not Approved`,
            html: emailHTML
          })

          console.log(`[Card Request] Rejection email sent to ${requesterEmail}`)
        }
      } catch (emailError) {
        console.error("[Card Request] Error sending email notification:", emailError)
        // Don't fail the request if email fails
      }
    }

    if (action === "approve") {
      await supabase.from("notifications").insert({
        user_id: null,
        type: "hod_approved_request",
        title: "New HOD Approved Card Request",
        message: `Business card request #${id.slice(0, 8)} has been approved by HOD`,
        reference_type: "card_request",
        reference_id: id,
        created_at: new Date().toISOString(),
      })
    }

    console.log(`[HOD Approval] Card request ${id} ${action}d by HOD ${hod_id || authUser?.id}`)

    return NextResponse.json({
      success: true,
      data,
      message: `Request ${action}d successfully`,
    })
  } catch (error: any) {
    console.error("[HOD Approval] Error:", error)
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
