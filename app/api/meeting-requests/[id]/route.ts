import { type NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"
import { sendEmail, getHODApprovalEmailHTML, getHODRejectionEmailHTML } from "@/lib/email-service"

/**
 * GET /api/meeting-requests/[id]
 * Fetch a single meeting request with full details
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, location_id, role_id, roles!inner(name), locations!inner(type)")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const locationType = (userProfile.locations as any)?.type || ""
    const userLocationId = userProfile.location_id

    const { data: meetingRequest, error } = await supabase
      .from("meeting_requests")
      .select(`
        *,
        requester:user_profiles!meeting_requests_requested_by_fkey(
          id,
          full_name,
          email,
          phone,
          location_id
        )
      `)
      .eq("id", id)
      .single()

    if (error || !meetingRequest) {
      console.error("[v0] Error fetching meeting request:", error)
      return NextResponse.json({ error: "Meeting request not found" }, { status: 404 })
    }

    const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office"].includes(roleName)
    const isHeadOffice =
      locationType === "head-office" || isHeadOfficeMarketing || ["admin", "director", "hod"].includes(roleName)
    const isRegionalMarketing = roleName === "marketing-regional" && !isHeadOffice
    const isOwner = meetingRequest.requested_by === authUser.id

    if (isRegionalMarketing) {
      const requesterLocationId = (meetingRequest.requester as any)?.location_id
      if (requesterLocationId !== userLocationId) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 })
      }
    } else if (!isHeadOffice && !isOwner) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Check if request has been assigned by marketing department
    const { data: marketingAssignment } = await supabase
      .from("marketing_team_assignments")
      .select("id")
      .eq("meeting_request_id", id)
      .eq("request_type", "meeting")
      .limit(1)
      .maybeSingle()

    const enrichedMeetingRequest = {
      ...meetingRequest,
      has_marketing_assignment: !!marketingAssignment,
    }

    return NextResponse.json({ success: true, data: enrichedMeetingRequest })
  } catch (error) {
    console.error("[v0] Error in GET meeting request by ID:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

/**
 * PATCH /api/meeting-requests/[id]
 * Update a meeting request
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, role_id, roles!inner(name), locations!inner(type)")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const locationType = (userProfile.locations as any)?.type || ""

    const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office"].includes(roleName)
    const isHeadOffice =
      locationType === "head-office" || isHeadOfficeMarketing || ["admin", "director", "hod"].includes(roleName)

    const { data: existingRequest } = await supabase
      .from("meeting_requests")
      .select(`
        *,
        requested_by_user:user_profiles!meeting_requests_requested_by_fkey(
          full_name,
          email
        )
      `)
      .eq("id", id)
      .single()

    if (!existingRequest) {
      return NextResponse.json({ error: "Meeting request not found" }, { status: 404 })
    }

    const isOwner = existingRequest.requested_by === authUser.id

    if (!isHeadOffice && !isOwner) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const body = await request.json()

    // Detect HOD approval/rejection for email notification
    const isHODApproval = body.request_status === "hod_approved" || body.hod_approved === true
    const isHODRejection = body.request_status === "hod_rejected" || body.hod_approved === false
    const statusChanged = existingRequest.request_status !== body.request_status

    // If HOD is approving/rejecting, get HOD details
    let hodDetails: any = null
    if ((isHODApproval || isHODRejection) && authUser?.id) {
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

    const { data, error } = await supabase.from("meeting_requests").update(body).eq("id", id).select().single()

    if (error) {
      console.error("[v0] Error updating meeting request:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Send email notification if HOD approved or rejected
    if ((isHODApproval || isHODRejection) && statusChanged && existingRequest.requested_by_user?.email) {
      try {
        const requesterEmail = existingRequest.requested_by_user.email
        const requesterName = existingRequest.requested_by_user.full_name || "Staff Member"
        const hodName = hodDetails?.full_name || "Head of Department"
        const departmentName = (hodDetails?.departments as any)?.department_name || "Your Department"

        if (isHODApproval) {
          const emailHTML = getHODApprovalEmailHTML({
            staffName: requesterName,
            requestType: "Meeting",
            requestId: id,
            hodName: hodName,
            department: departmentName,
            approvalDate: new Date().toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            }),
          })

          await sendEmail({
            to: requesterEmail,
            subject: `✅ Your Meeting Request #${id} Has Been Approved`,
            html: emailHTML,
          })

          console.log(`[Meeting Request] Approval email sent to ${requesterEmail}`)
        } else if (isHODRejection) {
          const emailHTML = getHODRejectionEmailHTML({
            staffName: requesterName,
            requestType: "Meeting",
            requestId: id,
            hodName: hodName,
            department: departmentName,
            rejectionDate: new Date().toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            }),
            reason: body.hod_comments || body.rejection_reason || "No reason provided",
          })

          await sendEmail({
            to: requesterEmail,
            subject: `❌ Your Meeting Request #${id} Was Not Approved`,
            html: emailHTML,
          })

          console.log(`[Meeting Request] Rejection email sent to ${requesterEmail}`)
        }
      } catch (emailError) {
        console.error("[Meeting Request] Error sending email notification:", emailError)
        // Don't fail the request update if email fails
      }
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Error in PATCH meeting request:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

/**
 * DELETE /api/meeting-requests/[id]
 * Delete a meeting request (soft delete)
 */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, role_id, roles!inner(name), locations!inner(type)")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const locationType = (userProfile.locations as any)?.type || ""

    const isHeadOffice = locationType === "head-office" || ["admin", "director", "hod"].includes(roleName)

    if (!isHeadOffice) {
      return NextResponse.json({ error: "Access denied. Only admins can delete requests." }, { status: 403 })
    }

    const { data, error } = await supabase
      .from("meeting_requests")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("[v0] Error deleting meeting request:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!data) {
      return NextResponse.json({ error: "Meeting request not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, message: "Meeting request cancelled successfully" })
  } catch (error) {
    console.error("[v0] Error in DELETE meeting request:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
