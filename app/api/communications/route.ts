import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import nodemailer from "nodemailer"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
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
    const { searchParams } = new URL(request.url)
    const type = searchParams.get("type") // 'messages' or 'campaigns'

    if (type === 'campaigns') {
      // Get marketing campaigns
      const { data: rawCampaigns, error } = await adminClient
        .from("marketing_campaigns")
        .select(`
          id,
          name,
          description,
          type,
          status,
          recipient_count,
          sent_count,
          opened_count,
          scheduled_for,
          created_at,
          created_by
        `)
        .order("created_at", { ascending: false })

      if (error) throw error

      // Manually fetch sender profiles
      const campaignsWithSenders = await Promise.all(
        (rawCampaigns || []).map(async (campaign: any) => {
          if (campaign.created_by) {
            const { data: profile } = await adminClient
              .from("profiles")
              .select("full_name")
              .eq("id", campaign.created_by)
              .single()
            
            return {
              ...campaign,
              sender: profile ? { full_name: profile.full_name } : null
            }
          }
          return { ...campaign, sender: null }
        })
      )

      return NextResponse.json({
        success: true,
        data: campaignsWithSenders
      })
    } else {
      // Get communications/messages - fetch all types including estimate/invoice emails
      const { data: rawCommunications, error } = await adminClient
        .from("communications")
        .select(`
          id,
          type,
          subject,
          recipient_email,
          recipient_name,
          recipient_phone,
          message_body,
          status,
          sent_at,
          opened_at,
          reference_type,
          reference_id,
          created_at,
          sent_by
        `)
        .order("created_at", { ascending: false })
        .limit(100)

      if (error) throw error

      // Manually fetch sender profiles
      const communicationsWithSenders = await Promise.all(
        (rawCommunications || []).map(async (comm: any) => {
          if (comm.sent_by) {
            const { data: profile } = await adminClient
              .from("profiles")
              .select("full_name")
              .eq("id", comm.sent_by)
              .single()
            
            return {
              ...comm,
              sender: profile ? { full_name: profile.full_name } : null
            }
          }
          return { ...comm, sender: null }
        })
      )

      return NextResponse.json({
        success: true,
        data: communicationsWithSenders
      })
    }

  } catch (error: any) {
    console.error("Error fetching communications:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const {
      type,
      subject,
      recipient_email,
      recipient_phone,
      recipient_name,
      message_body,
      reference_type,
      reference_id
    } = await request.json()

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

    // Handle EMAIL communication
    if (type === 'email') {
      // Get SMTP settings from system_settings table
      const { data: smtpSetting } = await adminClient
        .from("system_settings")
        .select("value")
        .eq("key", "smtp")
        .single()

      if (!smtpSetting || !smtpSetting.value) {
        throw new Error("No active SMTP configuration found")
      }

      // Parse SMTP configuration from JSON
      const smtpConfig = JSON.parse(smtpSetting.value)

      console.log('📧 Creating email transporter...')
      const transporter = nodemailer.createTransport({
        host: smtpConfig.smtp_host,
        port: parseInt(smtpConfig.smtp_port),
        secure: smtpConfig.smtp_port === '465',
        auth: {
          user: smtpConfig.smtp_username,
          pass: smtpConfig.smtp_password,
        },
      })

    // Create professional HTML email
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
        <div style="max-width: 600px; margin: 20px auto; background-color: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); padding: 32px 28px; text-align: center;">
            <h1 style="margin: 0; color: white; font-size: 24px; font-weight: 600;">Quality Control Company Limited</h1>
            <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.9); font-size: 14px;">Professional Pest Control Services</p>
          </div>

          <!-- Content -->
          <div style="padding: 28px;">
            <p style="margin: 0 0 16px 0; color: #374151; font-size: 15px; line-height: 1.6;">${message_body.replace(/\n/g, '<br>')}</p>
          </div>

          <!-- Footer -->
          <div style="background-color: #f9fafb; padding: 20px 28px; border-top: 1px solid #e5e7eb;">
            <div style="text-align: center; color: #6b7280; font-size: 13px; line-height: 1.6;">
              <p style="margin: 0 0 8px 0; font-weight: 500; color: #374151;">Quality Control Company Limited (QCCOBOD)</p>
              <p style="margin: 0 0 4px 0;">P.O BOX M54, ACCRA</p>
              <p style="margin: 0 0 4px 0;">
                <a href="http://www.qccgh.com" style="color: #3b82f6; text-decoration: none;">www.qccgh.com</a> | 
                <a href="mailto:info@qccgh.com" style="color: #3b82f6; text-decoration: none;">info@qccgh.com</a>
              </p>
              <p style="margin: 0;">GA-105-8378 | +233-571-461-114</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `

      console.log('📧 Sending email to:', recipient_email)
      
      // Send email
      const mailOptions = {
        from: `"${smtpConfig.smtp_from_name}" <${smtpConfig.smtp_from_email}>`,
        to: recipient_email,
        subject: subject,
        text: message_body,
        html: htmlContent,
      }

      const info = await transporter.sendMail(mailOptions)
      console.log('📧 Email sent successfully:', info.messageId)

      // Insert communication record
      const { data: communication, error } = await adminClient
        .from("communications")
        .insert([{
          type: 'email',
          subject,
          recipient_email,
          recipient_name,
          message_body,
          reference_type,
          reference_id,
          sent_by: authUser.id,
          status: 'sent',
          sent_at: new Date().toISOString(),
          smtp_message_id: info.messageId
        }])
        .select()
        .single()

      if (error) throw error

      return NextResponse.json({
        success: true,
        data: communication,
        message: "Email sent successfully"
      })
    }

    // Handle SMS communication
    if (type === 'sms') {
      // Get Twilio settings from system_settings table
      const { data: twilioSetting } = await adminClient
        .from("system_settings")
        .select("value")
        .eq("key", "twilio")
        .single()

      if (!twilioSetting || !twilioSetting.value) {
        throw new Error("No active Twilio configuration found")
      }

      // Parse Twilio configuration from JSON
      const twilioConfig = JSON.parse(twilioSetting.value)

      console.log('📱 Sending SMS to:', recipient_phone)

      // Import Twilio dynamically
      const twilio = require('twilio')
      const client = twilio(twilioConfig.twilio_account_sid, twilioConfig.twilio_auth_token)

      // Send SMS
      const message = await client.messages.create({
        body: message_body,
        from: twilioConfig.twilio_phone_number,
        to: recipient_phone,
      })

      console.log('📱 SMS sent successfully:', message.sid)

      // Insert communication record
      const { data: communication, error } = await adminClient
        .from("communications")
        .insert([{
          type: 'sms',
          subject: null,
          recipient_phone,
          recipient_name,
          recipient_email: recipient_email || null,
          message_body,
          reference_type,
          reference_id,
          sent_by: authUser.id,
          status: 'sent',
          sent_at: new Date().toISOString(),
          smtp_message_id: message.sid
        }])
        .select()
        .single()

      if (error) throw error

      return NextResponse.json({
        success: true,
        data: communication,
        message: "SMS sent successfully"
      })
    }

    return NextResponse.json(
      { error: "Invalid communication type. Must be 'email' or 'sms'" },
      { status: 400 }
    )

  } catch (error: any) {
    console.error("Error sending communication:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
