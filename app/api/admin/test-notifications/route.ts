import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import twilio from "twilio"
import nodemailer from "nodemailer"

export async function POST(request: NextRequest) {
  try {
    // Get the authenticated user
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { email, phone, testType } = body // testType can be 'email', 'sms', or 'both'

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

    const results = {
      email: { success: false, message: "", details: "" },
      sms: { success: false, message: "", details: "" },
    }

    // Test EMAIL (SMTP)
    if (testType === "email" || testType === "both") {
      if (!email || !email.includes("@")) {
        results.email = {
          success: false,
          message: "Invalid email address",
          details: "Please provide a valid email address",
        }
      } else {
        try {
          // Get SMTP settings
          const { data: smtpSettingsData } = await adminSupabase
            .from("system_settings")
            .select("value")
            .eq("key", "smtp")
            .single()

          if (!smtpSettingsData) {
            results.email = {
              success: false,
              message: "SMTP settings not configured",
              details: "Please configure SMTP settings in System Settings",
            }
          } else {
            const smtpSettings = JSON.parse(smtpSettingsData.value)

            if (!smtpSettings.smtp_host || !smtpSettings.smtp_username || !smtpSettings.smtp_password) {
              results.email = {
                success: false,
                message: "Incomplete SMTP configuration",
                details: "Missing required SMTP settings (Host, Username, or Password)",
              }
            } else {
              // Create transporter
              const transporter = nodemailer.createTransport({
                host: smtpSettings.smtp_host,
                port: Number.parseInt(smtpSettings.smtp_port) || 587,
                secure: Number.parseInt(smtpSettings.smtp_port) === 465,
                auth: {
                  user: smtpSettings.smtp_username,
                  pass: smtpSettings.smtp_password,
                },
              })

              const testTime = new Date().toLocaleString()
              const emailHTML = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
                    <h1 style="margin: 0; font-size: 28px;">✉️ Email Test Successful!</h1>
                    <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">QCC Marketing App - SMTP Configuration Test</p>
                  </div>
                  
                  <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
                    <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
                      <strong>Congratulations! 🎉</strong>
                    </p>
                    
                    <p style="font-size: 15px; color: #374151; line-height: 1.6;">
                      Your SMTP email configuration is working correctly. This is a test message sent from your QCC Marketing & Accounts Management System.
                    </p>
                    
                    <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 25px 0;">
                      <h3 style="margin: 0 0 15px 0; color: #1f2937; font-size: 18px;">📋 Test Details</h3>
                      <table style="width: 100%; border-collapse: collapse;">
                        <tr>
                          <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Test Type:</strong></td>
                          <td style="padding: 8px 0; color: #111827; font-size: 14px;">SMTP Email Configuration</td>
                        </tr>
                        <tr>
                          <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Test Time:</strong></td>
                          <td style="padding: 8px 0; color: #111827; font-size: 14px;">${testTime}</td>
                        </tr>
                        <tr>
                          <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Recipient:</strong></td>
                          <td style="padding: 8px 0; color: #111827; font-size: 14px;">${email}</td>
                        </tr>
                        <tr>
                          <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Status:</strong></td>
                          <td style="padding: 8px 0; color: #10b981; font-size: 14px;"><strong>✓ Delivered Successfully</strong></td>
                        </tr>
                      </table>
                    </div>
                    
                    <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;">
                      <p style="margin: 0; color: #065f46; font-size: 14px;">
                        <strong>✓ Email Service Active:</strong> Your system is now ready to send automated emails including estimates, invoices, payment reminders, and notifications.
                      </p>
                    </div>
                    
                    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
                    
                    <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                      This is a test notification from QCC Marketing & Accounts Management System.<br>
                      If you did not request this test, please contact your system administrator.
                    </p>
                  </div>
                </div>
              `

              // Send test email
              const info = await transporter.sendMail({
                from: `"${smtpSettings.smtp_from_name || "QCC Marketing"}" <${smtpSettings.smtp_from_email}>`,
                to: email,
                subject: `QCC Marketing App - Email Test (${testTime})`,
                html: emailHTML,
              })

              console.log(`[v0] Test email sent successfully to ${email}, Message ID: ${info.messageId}`)

              results.email = {
                success: true,
                message: "Test email sent successfully!",
                details: `Message ID: ${info.messageId}. Check your inbox at ${email}`,
              }
            }
          }
        } catch (error: any) {
          console.error("[v0] Email test error:", error)
          results.email = {
            success: false,
            message: "Failed to send test email",
            details: error.message || "Unknown error occurred",
          }
        }
      }
    }

    // Test SMS (Twilio)
    if (testType === "sms" || testType === "both") {
      if (!phone || !phone.startsWith("+")) {
        results.sms = {
          success: false,
          message: "Invalid phone number",
          details: "Phone number must include country code (e.g., +233208161477)",
        }
      } else {
        try {
          // Get Twilio settings
          const { data: twilioSettingsData } = await adminSupabase
            .from("system_settings")
            .select("value")
            .eq("key", "twilio")
            .single()

          if (!twilioSettingsData) {
            results.sms = {
              success: false,
              message: "Twilio settings not configured",
              details: "Please configure Twilio settings in System Settings",
            }
          } else {
            const twilioSettings = JSON.parse(twilioSettingsData.value)

            if (
              !twilioSettings.twilio_account_sid ||
              !twilioSettings.twilio_auth_token ||
              !twilioSettings.twilio_phone_number
            ) {
              results.sms = {
                success: false,
                message: "Incomplete Twilio configuration",
                details: "Missing required Twilio settings (Account SID, Auth Token, or Phone Number)",
              }
            } else {
              // Create Twilio client
              const client = twilio(twilioSettings.twilio_account_sid, twilioSettings.twilio_auth_token)

              // Send test SMS
              const testTime = new Date().toLocaleString()
              const testMessage = `QCC Marketing App SMS Test - ${testTime}\n\n✓ Your Twilio configuration is working correctly!\n\nYour system can now send:\n- Payment reminders\n- Request notifications\n- Status updates\n\nThis is a test message from QCC Marketing & Accounts Management System.`

              const message = await client.messages.create({
                body: testMessage,
                from: twilioSettings.twilio_phone_number,
                to: phone,
              })

              console.log(`[v0] Test SMS sent successfully to ${phone}, Message SID: ${message.sid}`)

              results.sms = {
                success: true,
                message: "Test SMS sent successfully!",
                details: `Message SID: ${message.sid}. Check your phone at ${phone}`,
              }
            }
          }
        } catch (error: any) {
          console.error("[v0] Twilio test error:", error)

          let errorMessage = "Failed to send test SMS"
          let details = error.message

          if (error.code === 20003) {
            errorMessage = "Authentication Error"
            details = "Invalid Twilio Account SID or Auth Token"
          } else if (error.code === 21211) {
            errorMessage = "Invalid 'To' Phone Number"
            details = "Please check the phone number format (include country code)"
          } else if (error.code === 21212) {
            errorMessage = "Invalid 'From' Phone Number"
            details = "Please check your Twilio phone number configuration"
          } else if (error.code === 21606) {
            errorMessage = "Phone Number Not Verified"
            details = "The phone number may need to be verified in your Twilio account (trial accounts)"
          }

          results.sms = {
            success: false,
            message: errorMessage,
            details: details,
          }
        }
      }
    }

    // Determine overall success
    const overallSuccess =
      (testType === "email" && results.email.success) ||
      (testType === "sms" && results.sms.success) ||
      (testType === "both" && results.email.success && results.sms.success)

    return NextResponse.json({
      success: overallSuccess,
      results,
      summary: {
        testType,
        emailTested: testType === "email" || testType === "both",
        smsTested: testType === "sms" || testType === "both",
        timestamp: new Date().toISOString(),
      },
    })
  } catch (error: any) {
    console.error("[v0] Notification test error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Test failed",
        error: error.message,
      },
      { status: 500 },
    )
  }
}
