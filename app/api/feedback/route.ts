import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"
import { sendEmail, getFeedbackThankYouEmailHTML, getFeedbackNotificationEmailHTML } from "@/lib/email-service"
import { normalizeRoleName } from "@/lib/roles"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const feedbackType = searchParams.get("feedbackType")
    const submitterType = searchParams.get("submitterType")

    // Get authenticated user
    const sessionSupabase = await createClient()
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const supabase = getSupabaseAdminClient()

    // Get user's role to determine access
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("role_id, roles!user_profiles_role_id_fkey(name)")
      .eq("id", authUser.id)
      .single()

    const roleName = (userProfile?.roles as any)?.name || ""
    
    // Only HO Marketing team can view all feedback
    const canViewAll = ["marketing-head-office", "marketing-head", "marketing-staff-ho", "admin", "director"].includes(roleName)

    let query = supabase
      .from("customer_feedback")
      .select(`
        id,
        submitted_by,
        submitter_email,
        submitter_name,
        submitter_type,
        feedback_type,
        rating,
        subject,
        message,
        related_request_id,
        related_estimate_id,
        related_invoice_id,
        status,
        priority,
        is_confidential,
        reviewed_by,
        reviewed_at,
        response,
        internal_notes,
        created_at,
        updated_at
      `)
      .order("created_at", { ascending: false })

    // Apply filters
    if (status) {
      query = query.eq("status", status)
    }
    if (feedbackType) {
      query = query.eq("feedback_type", feedbackType)
    }
    if (submitterType) {
      query = query.eq("submitter_type", submitterType)
    }

    // If not HO Marketing, only show user's own feedback
    if (!canViewAll) {
      query = query.eq("submitted_by", authUser.id)
    }

    const { data: feedback, error } = await query

    if (error) {
      console.error("[Feedback API] Error fetching feedback:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    // For non-HO Marketing users, only show their own feedback (already filtered by query)
    const sanitizedFeedback = feedback

    return NextResponse.json({ 
      success: true, 
      feedback: sanitizedFeedback,
      canViewAll
    })
  } catch (error: any) {
    console.error("[Feedback API] Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const {
      submitter_email,
      submitter_name,
      submitter_type,
      feedback_type,
      rating,
      subject,
      message,
      related_request_id,
      related_estimate_id,
      related_invoice_id,
      is_anonymous,
    } = body

    // Validate required fields
    if (!submitter_email || !submitter_name || !submitter_type || !feedback_type || !subject || !message) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Get authenticated user (optional for non-staff clients)
    const sessionSupabase = await createClient()
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    const supabase = getSupabaseAdminClient()

    // Determine submitter details from authenticated profile when available
    const staffRoles = ["marketing-head-office", "marketing-head", "marketing-staff-ho", "admin", "director"]
    let finalSubmitterEmail = submitter_email
    let finalSubmitterName = submitter_name
    let finalSubmitterType: "staff" | "client" | "non-staff" = submitter_type === "non-staff" ? "non-staff" : submitter_type === "staff" ? "staff" : "client"

    if (authUser) {
      const { data: userProfile, error: profileError } = await supabase
        .from("user_profiles")
        .select("full_name, email, user_type, roles!user_profiles_role_id_fkey(name)")
        .eq("id", authUser.id)
        .single()

      if (profileError) {
        console.error("[Feedback API] Error fetching user profile:", profileError)
      }

      const profileRoleName = (userProfile?.roles as any)?.name || userProfile?.user_type || ""
      const normalizedRole = normalizeRoleName(profileRoleName)

      finalSubmitterEmail = userProfile?.email || authUser.email || submitter_email
      finalSubmitterName = userProfile?.full_name || submitter_name

      if (normalizedRole === "non-staff") {
        finalSubmitterType = "non-staff"
      } else if (staffRoles.includes(normalizedRole)) {
        finalSubmitterType = "staff"
      } else {
        finalSubmitterType = "client"
      }
    }

    // Create feedback entry
    const feedbackData = {
      submitted_by: authUser?.id || null,
      submitter_email: finalSubmitterEmail,
      submitter_name: finalSubmitterName,
      submitter_type: finalSubmitterType,
      feedback_type,
      rating: rating || null,
      subject,
      message,
      related_request_id: related_request_id || null,
      related_estimate_id: related_estimate_id || null,
      related_invoice_id: related_invoice_id || null,
      is_confidential: true,
      status: "pending",
      priority: "normal",
    }

    const { data: feedback, error } = await supabase
      .from("customer_feedback")
      .insert(feedbackData)
      .select()
      .single()

    if (error) {
      console.error("[Feedback API] Error creating feedback:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    // Send thank you email to submitter
    try {
      const thankYouHTML = getFeedbackThankYouEmailHTML({
        submitterName: finalSubmitterName,
        feedbackType: feedback_type,
        subject,
        isAnonymous: false, // All feedback is confidential but not anonymous
      })

      await sendEmail({
        to: submitter_email,
        subject: "Thank You for Your Feedback - QCC Marketing",
        html: thankYouHTML,
      })

      console.log("[Feedback API] Thank you email sent to:", submitter_email)
    } catch (emailError) {
      console.error("[Feedback API] Error sending thank you email:", emailError)
      // Don't fail the request if email fails
    }

    // Send notification to HO Marketing team
    try {
      // Get all HO Marketing team members
      const { data: hoMarketingUsers } = await supabase
        .from("user_profiles")
        .select("email, full_name, roles!user_profiles_role_id_fkey(name)")
        .in("roles.name", ["marketing-head-office", "marketing-head", "admin"])
        .eq("is_active", true)

      if (hoMarketingUsers && hoMarketingUsers.length > 0) {
        const notificationHTML = getFeedbackNotificationEmailHTML({
          feedbackId: feedback.id,
          submitterName: finalSubmitterName,
          submitterType: finalSubmitterType,
          feedbackType: feedback_type,
          rating,
          subject,
          message,
          isAnonymous: false,
          submittedAt: new Date(feedback.created_at).toLocaleString(),
        })

        // Send to all HO Marketing team members
        const emailPromises = hoMarketingUsers.map(user =>
          sendEmail({
            to: user.email,
            subject: `New Customer Feedback: ${subject}`,
            html: notificationHTML,
          })
        )

        await Promise.all(emailPromises)
        console.log(`[Feedback API] Notification emails sent to ${hoMarketingUsers.length} HO Marketing team members`)
      }
    } catch (emailError) {
      console.error("[Feedback API] Error sending notification emails:", emailError)
      // Don't fail the request if email fails
    }

    return NextResponse.json({
      success: true,
      feedback,
      message: "Thank you for your feedback! We appreciate your input.",
    })
  } catch (error: any) {
    console.error("[Feedback API] Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
