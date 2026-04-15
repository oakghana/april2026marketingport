import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"
import { sendEmail } from "@/lib/email-service"

export const dynamic = "force-dynamic"

// Mark a pest request as completed (Marketing staff)
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const supabaseAdmin = getSupabaseAdminClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile to verify they're marketing staff
    const { data: profile } = await supabaseAdmin
      .from("user_profiles")
      .select("id, full_name, roles!user_profiles_role_id_fkey(name)")
      .eq("id", user.id)
      .single()

    if (!profile) {
      return NextResponse.json({ success: false, error: "Profile not found" }, { status: 404 })
    }

    const roleData = Array.isArray(profile.roles) ? profile.roles[0] : profile.roles
    const roleName = roleData?.name || ""
    const isMarketing = ["marketing-head", "marketing-head-office", "marketing-staff", "marketing-staff-ho", "regional-marketing"].includes(roleName)

    if (!isMarketing) {
      return NextResponse.json(
        { success: false, error: "Only Marketing staff can mark requests as completed" },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { completionNotes } = body

    // Update the pest request
    const { data: updated, error: updateError } = await supabaseAdmin
      .from("pest_requests")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        completed_by: user.id,
        completion_notes: completionNotes || null,
        completion_notified: false // Will trigger notification modal
      })
      .eq("id", id)
      .select(`
        *,
        user_profiles!pest_requests_user_id_fkey(full_name, email)
      `)
      .single()

    if (updateError) {
      console.error("[Complete Pest Request] Error updating request:", updateError)
      return NextResponse.json(
        { success: false, error: updateError.message },
        { status: 500 }
      )
    }

    console.log(`[Complete Pest Request] Request ${id} marked as completed by ${profile.full_name}`)

    // Send email notification to requester
    try {
      const requesterProfile: any = Array.isArray((updated as any).user_profiles)
        ? (updated as any).user_profiles[0]
        : (updated as any).user_profiles
      const requesterEmail = requesterProfile?.email
      const requesterName = requesterProfile?.full_name || "User"

      if (requesterEmail) {
        const emailHTML = getCompletionEmailHTML({
          staffName: requesterName,
          requestNumber: updated.request_number || id,
          completedBy: profile.full_name,
          completionDate: new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          }),
          completionNotes: completionNotes || "Your pest control request has been successfully completed."
        })

        await sendEmail({
          to: requesterEmail,
          subject: "✅ Your Pest Control Request Has Been Completed",
          html: emailHTML
        })

        console.log(`[Complete Pest Request] Email sent to ${requesterEmail}`)
      }
    } catch (emailError) {
      console.error("[Complete Pest Request] Error sending email:", emailError)
      // Don't fail the request if email fails
    }

    return NextResponse.json({
      success: true,
      data: updated,
      message: "Request marked as completed successfully"
    })
  } catch (error: any) {
    console.error("[Complete Pest Request] Error:", error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}

// Helper function for completion email HTML
function getCompletionEmailHTML({
  staffName,
  requestNumber,
  completedBy,
  completionDate,
  completionNotes
}: {
  staffName: string
  requestNumber: string
  completedBy: string
  completionDate: string
  completionNotes: string
}) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Pest Request Completed</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f4f4f4; padding: 20px;">
        <tr>
          <td align="center">
            <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
              
              <!-- Header -->
              <tr>
                <td style="background: linear-gradient(135deg, #16a34a 0%, #15803d 100%); padding: 30px; text-align: center;">
                  <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">
                    ✅ Request Completed
                  </h1>
                  <p style="color: #dcfce7; margin: 10px 0 0; font-size: 14px;">
                    QCC Ghana Limited - Marketing Department
                  </p>
                </td>
              </tr>

              <!-- Content -->
              <tr>
                <td style="padding: 40px 30px;">
                  <p style="font-size: 16px; color: #333333; margin: 0 0 20px;">
                    Dear <strong>${staffName}</strong>,
                  </p>

                  <p style="font-size: 16px; color: #333333; margin: 0 0 20px; line-height: 1.6;">
                    We are pleased to inform you that your <strong>Pest Control</strong> request has been successfully completed.
                  </p>

                  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f0fdf4; border-left: 4px solid #16a34a; padding: 20px; margin: 20px 0; border-radius: 4px;">
                    <tr>
                      <td>
                        <p style="font-size: 14px; color: #166534; margin: 0 0 10px;"><strong>Request Details:</strong></p>
                        <p style="font-size: 14px; color: #166534; margin: 5px 0;">
                          <strong>Request Number:</strong> #${requestNumber}
                        </p>
                        <p style="font-size: 14px; color: #166534; margin: 5px 0;">
                          <strong>Completed By:</strong> ${completedBy}
                        </p>
                        <p style="font-size: 14px; color: #166534; margin: 5px 0;">
                          <strong>Completion Date:</strong> ${completionDate}
                        </p>
                      </td>
                    </tr>
                  </table>

                  ${completionNotes ? `
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
                      <tr>
                        <td>
                          <p style="font-size: 14px; color: #92400e; margin: 0 0 5px;"><strong>Completion Notes:</strong></p>
                          <p style="font-size: 14px; color: #92400e; margin: 0; line-height: 1.5;">
                            ${completionNotes}
                          </p>
                        </td>
                      </tr>
                    </table>
                  ` : ''}

                  <p style="font-size: 16px; color: #333333; margin: 30px 0 20px; line-height: 1.6;">
                    Please log in to your dashboard to view the complete details. If you have any questions or concerns, please contact the Marketing Department.
                  </p>

                  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin: 30px 0;">
                    <tr>
                      <td align="center">
                        <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://qcctracker.com'}/dashboard" 
                           style="display: inline-block; background-color: #16a34a; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 6px; font-size: 16px; font-weight: bold;">
                          View Dashboard
                        </a>
                      </td>
                    </tr>
                  </table>

                  <p style="font-size: 14px; color: #666666; margin: 30px 0 0; line-height: 1.6;">
                    Thank you for using QCC Tracker.
                  </p>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="background-color: #f9fafb; padding: 20px 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                  <p style="font-size: 14px; color: #666666; margin: 0 0 10px;">
                    <strong>QCC Ghana Limited</strong>
                  </p>
                  <p style="font-size: 12px; color: #999999; margin: 0;">
                    Quality • Compliance • Care
                  </p>
                  <p style="font-size: 12px; color: #999999; margin: 10px 0 0;">
                    marketing@qccgh.com | Head Office Reception
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `
}
