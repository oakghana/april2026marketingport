import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import nodemailer from "nodemailer"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const { email } = body

    console.log(`[Invoice Email] Sending invoice ${id} to ${email}`)

    if (!email) {
      return NextResponse.json({ success: false, error: "Email address is required" }, { status: 400 })
    }

    const supabase = getSupabaseAdminClient()
    const cookieStore = await cookies()
    const authClient = createServerClient(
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
    } = await authClient.auth.getUser()

    // Fetch invoice details
    const { data: invoice, error } = await supabase
      .from("invoices")
      .select(
        `
        *,
        client:clients(name, email, phone),
        estimate:estimates_table(estimate_number, jcr_number)
      `,
      )
      .eq("id", id)
      .single()

    if (error || !invoice) {
      return NextResponse.json({ success: false, error: "Invoice not found" }, { status: 404 })
    }

    // Get SMTP settings from system_settings table
    const { data: smtpSetting, error: smtpError } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", "smtp")
      .single()

    if (smtpError || !smtpSetting || !smtpSetting.value) {
      console.error("[Invoice Email] No active SMTP configuration found")
      return NextResponse.json({ 
        success: false, 
        error: "Email service not configured. Please configure SMTP settings first." 
      }, { status: 500 })
    }

    // Parse SMTP configuration from JSON
    const smtpSettings = JSON.parse(smtpSetting.value)

    // Generate invoice view link (no PDF attachment needed)
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qccmarketingapp.com'
    const invoiceViewLink = `${baseUrl}/dashboard/invoices/view/${invoice.id}`
    const invoicePdfLink = `${baseUrl}/api/invoices/${invoice.id}/pdf`

    // Build email content
    const emailBody = `
Dear ${invoice.client?.name || "Valued Client"},

Please find invoice ${invoice.invoice_number} for the amount of GHS ${invoice.total_amount?.toFixed(2)}.

Invoice Details:
- Invoice Number: ${invoice.invoice_number}
- Date: ${new Date(invoice.invoice_date || invoice.created_at).toLocaleDateString()}
- Amount: GHS ${invoice.total_amount?.toFixed(2)}
- Due Date: ${invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : "Upon receipt"}

You can view or download your invoice using the links below:
🔗 View Invoice: ${invoiceViewLink}
📄 Download PDF: ${invoicePdfLink}

Please make payment according to the terms specified in the invoice.

If you have any questions, please contact us.

Thank you for your business.

Quality Control Company Limited (QCCOBOD)
P.O BOX M54, ACCRA
www.qccgh.com / info@qccgh.com
GA-105-8378 / +233-571-461-114
`

    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #d97706; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; background-color: #f9fafb; }
    .details { background-color: white; padding: 15px; margin: 20px 0; border-left: 4px solid #d97706; }
    .button { display: inline-block; padding: 12px 24px; margin: 10px 5px; background-color: #d97706; color: white; text-decoration: none; border-radius: 4px; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>Invoice ${invoice.invoice_number}</h2>
    </div>
    <div class="content">
      <p>Dear ${invoice.client?.name || "Valued Client"},</p>
      <p>Please find invoice ${invoice.invoice_number} for the amount of <strong>GHS ${invoice.total_amount?.toFixed(2)}</strong>.</p>
      
      <div class="details">
        <strong>Invoice Details:</strong><br>
        <strong>Invoice Number:</strong> ${invoice.invoice_number}<br>
        <strong>Date:</strong> ${new Date(invoice.invoice_date || invoice.created_at).toLocaleDateString()}<br>
        <strong>Amount:</strong> GHS ${invoice.total_amount?.toFixed(2)}<br>
        <strong>Due Date:</strong> ${invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : "Upon receipt"}
      </div>

      <p><strong>Access Your Invoice:</strong></p>
      <div style="text-align: center;">
        <a href="${invoiceViewLink}" class="button">🔗 View Invoice</a>
        <a href="${invoicePdfLink}" class="button">📄 Download PDF</a>
      </div>

      <p>Please make payment according to the terms specified in the invoice.</p>
      <p>If you have any questions, please contact us.</p>
      <p>Thank you for your business.</p>
    </div>
    <div class="footer">
      <strong>Quality Control Company Limited (QCCOBOD)</strong><br>
      P.O BOX M54, ACCRA<br>
      www.qccgh.com / info@qccgh.com<br>
      GA-105-8378 / +233-571-461-114
    </div>
  </div>
</body>
</html>
`

    // Send email with nodemailer
    try {
      console.log('[Invoice Email] Creating email transporter...')
      const transporter = nodemailer.createTransport({
        host: smtpSettings.smtp_host,
        port: parseInt(smtpSettings.smtp_port),
        secure: smtpSettings.smtp_port === '465',
        auth: {
          user: smtpSettings.smtp_username,
          pass: smtpSettings.smtp_password,
        },
      })

      const mailOptions = {
        from: `"${smtpSettings.smtp_from_name || 'QCC Marketing'}" <${smtpSettings.smtp_from_email}>`,
        to: email,
        subject: `Invoice ${invoice.invoice_number} from Quality Control Company`,
        text: emailBody,
        html: emailHtml,
      }

      console.log('[Invoice Email] Sending email to:', email)
      const info = await transporter.sendMail(mailOptions)
      console.log('[Invoice Email] Email sent successfully:', info.messageId)

      // Update invoice status to 'sent' if it was 'pending'
      if (invoice.status === "pending") {
        await supabase
          .from("invoices")
          .update({ 
            status: "sent", 
            sent_to_client_at: new Date().toISOString() 
          })
          .eq("id", id)
      }

      // Log the email to communications table for tracking
      try {
        const adminClient = getSupabaseAdminClient()
        await adminClient
          .from("communications")
          .insert([{
            type: 'email',
            subject: mailOptions.subject,
            recipient_email: email,
            recipient_name: invoice.client?.name || 'Client',
            message_body: emailBody,
            reference_type: 'invoice',
            reference_id: invoice.id,
            sent_by: authUser?.id ?? null,
            status: 'sent',
            sent_at: new Date().toISOString(),
            smtp_message_id: info.messageId
          }])
        console.log('📧 Invoice email logged to communications table')
      } catch (logError: any) {
        console.error('⚠️ Failed to log invoice email to communications table:', logError)
        // Don't fail the entire request if logging fails
      }

      return NextResponse.json({
        success: true,
        message: `Invoice ${invoice.invoice_number} emailed to ${email} with view/download links`,
      })

    } catch (emailError: any) {
      console.error('[Invoice Email] Error sending email:', emailError)

      return NextResponse.json({ 
        success: false, 
        error: "Failed to send email: " + emailError.message 
      }, { status: 500 })
    }

  } catch (error: any) {
    console.error("[Invoice Email] Error:", error)
    return NextResponse.json({ success: false, error: error.message || "Failed to send email" }, { status: 500 })
  }
}
