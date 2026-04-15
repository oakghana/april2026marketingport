import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import nodemailer from "nodemailer"

export async function POST(request: NextRequest) {
  try {
    // Get the authenticated user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { email } = body

    const adminSupabase = getSupabaseAdminClient()

    // Check if user is admin
    const { data: userProfile } = await adminSupabase
      .from("user_profiles")
      .select("id, role_id, roles!user_profiles_role_id_fkey!inner(name)")
      .eq("id", user.id)
      .single()

    if (!userProfile || (userProfile.roles as any)?.name !== "admin") {
      return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
    }

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        {
          success: false,
          message: "Valid email address is required",
        },
        { status: 400 }
      )
    }

    // Get SMTP settings
    const { data: smtpSettingsData } = await adminSupabase
      .from("system_settings")
      .select("value")
      .eq("key", "smtp")
      .single()

    if (!smtpSettingsData) {
      return NextResponse.json({
        success: false,
        message: "SMTP settings not configured",
        details: "Please configure SMTP settings before testing",
      })
    }

    const smtpSettings = JSON.parse(smtpSettingsData.value)

    if (!smtpSettings.smtp_host || !smtpSettings.smtp_username || !smtpSettings.smtp_password) {
      return NextResponse.json({
        success: false,
        message: "Incomplete SMTP configuration",
        details: "Missing required SMTP settings (host, username, or password)",
      })
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      host: smtpSettings.smtp_host,
      port: parseInt(smtpSettings.smtp_port) || 587,
      secure: parseInt(smtpSettings.smtp_port) === 465, // true for 465, false for other ports
      auth: {
        user: smtpSettings.smtp_username,
        pass: smtpSettings.smtp_password,
      },
    })

    // Verify connection
    await transporter.verify()

    // Send test email
    const testTime = new Date().toLocaleString()
    const info = await transporter.sendMail({
      from: `"${smtpSettings.smtp_from_name}" <${smtpSettings.smtp_from_email}>`,
      to: email,
      subject: "QCC Marketing App - SMTP Test Email",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">SMTP Test Successful!</h2>
          <p>This is a test email from your QCC Marketing App SMTP configuration.</p>
          
          <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="margin: 0 0 10px 0; color: #555;">Test Details:</h3>
            <p style="margin: 5px 0;"><strong>Test Time:</strong> ${testTime}</p>
            <p style="margin: 5px 0;"><strong>SMTP Host:</strong> ${smtpSettings.smtp_host}</p>
            <p style="margin: 5px 0;"><strong>SMTP Port:</strong> ${smtpSettings.smtp_port}</p>
            <p style="margin: 5px 0;"><strong>From Email:</strong> ${smtpSettings.smtp_from_email}</p>
          </div>
          
          <p style="color: #666; font-size: 14px;">
            If you received this email, your SMTP configuration is working correctly.
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #999; font-size: 12px;">
            This email was sent automatically by QCC Marketing App for testing purposes.
          </p>
        </div>
      `,
    })

    console.log(`[v0] Test email sent successfully to ${email}, Message ID: ${info.messageId}`)

    return NextResponse.json({
      success: true,
      message: "Test email sent successfully!",
      details: `Message ID: ${info.messageId}. Check your inbox (and spam folder).`,
    })
  } catch (error: any) {
    console.error("[v0] SMTP test error:", error)

    let errorMessage = "Failed to send test email"
    let details = error.message

    if (error.code === "EAUTH") {
      errorMessage = "SMTP Authentication failed"
      details = "Please check your username and password"
    } else if (error.code === "ECONNECTION") {
      errorMessage = "Connection to SMTP server failed"
      details = "Please check your host and port settings"
    } else if (error.code === "ETIMEDOUT") {
      errorMessage = "Connection timeout"
      details = "SMTP server is not responding"
    }

    return NextResponse.json({
      success: false,
      message: errorMessage,
      details: details,
    })
  }
}
