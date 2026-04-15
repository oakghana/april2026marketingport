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

    console.log(`[Payment Email] Sending payment receipt ${id} to ${email}`)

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

    // Fetch payment details with related data
    const { data: payment, error } = await supabase
      .from("payments")
      .select(`
        *,
        invoice:invoices(
          id,
          invoice_number,
          total_amount,
          client:clients(name, email, phone)
        )
      `)
      .eq("id", id)
      .single()

    if (error || !payment) {
      return NextResponse.json({ success: false, error: "Payment not found" }, { status: 404 })
    }

    // Get SMTP settings from system_settings table
    const { data: smtpSetting, error: smtpError } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", "smtp")
      .single()

    if (smtpError || !smtpSetting || !smtpSetting.value) {
      console.error("[Payment Email] No active SMTP configuration found")
      return NextResponse.json({ 
        success: false, 
        error: "Email service not configured. Please configure SMTP settings first." 
      }, { status: 500 })
    }

    // Parse SMTP configuration from JSON
    const smtpSettings = JSON.parse(smtpSetting.value)

    // Generate receipt view link
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qccmarketingapp.com'
    const receiptViewLink = `${baseUrl}/dashboard/payments/${payment.id}/receipt`
    const receiptPdfLink = `${baseUrl}/api/payments/${payment.id}/receipt/pdf`

    const clientName = payment.invoice?.client?.name || "Valued Client"
    const paymentAmount = payment.amount_paid || payment.amount || 0
    const invoiceNumber = payment.invoice?.invoice_number || "N/A"
    const paymentDate = new Date(payment.payment_date || payment.created_at).toLocaleDateString()
    const paymentMethod = payment.payment_method || "Cash"
    const paymentRef = payment.payment_reference || payment.payment_number || payment.id

    // Build email content
    const emailBody = `
Dear ${clientName},

Thank you for your payment of GHS ${paymentAmount.toFixed(2)}.

Payment Receipt Details:
- Receipt Number: ${paymentRef}
- Invoice Number: ${invoiceNumber}
- Amount Paid: GHS ${paymentAmount.toFixed(2)}
- Payment Date: ${paymentDate}
- Payment Method: ${paymentMethod}

You can view or download your payment receipt using the links below:
🔗 View Receipt: ${receiptViewLink}
📄 Download PDF: ${receiptPdfLink}

We appreciate your business and prompt payment.

If you have any questions about this payment or your receipt, please contact us.

Thank you for choosing our services.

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
    .header { background-color: #16a34a; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; background-color: #f9fafb; }
    .details { background-color: white; padding: 15px; margin: 20px 0; border-left: 4px solid #16a34a; }
    .button { display: inline-block; padding: 12px 24px; margin: 10px 5px; background-color: #16a34a; color: white; text-decoration: none; border-radius: 4px; }
    .amount { font-size: 24px; color: #16a34a; font-weight: bold; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>✓ Payment Receipt</h2>
    </div>
    <div class="content">
      <p>Dear ${clientName},</p>
      <p>Thank you for your payment of <span class="amount">GHS ${paymentAmount.toFixed(2)}</span></p>
      
      <div class="details">
        <strong>Payment Receipt Details:</strong><br>
        <strong>Receipt Number:</strong> ${paymentRef}<br>
        <strong>Invoice Number:</strong> ${invoiceNumber}<br>
        <strong>Amount Paid:</strong> GHS ${paymentAmount.toFixed(2)}<br>
        <strong>Payment Date:</strong> ${paymentDate}<br>
        <strong>Payment Method:</strong> ${paymentMethod}
      </div>

      <p><strong>Access Your Receipt:</strong></p>
      <div style="text-align: center;">
        <a href="${receiptViewLink}" class="button">🔗 View Receipt</a>
        <a href="${receiptPdfLink}" class="button">📄 Download PDF</a>
      </div>

      <p>We appreciate your business and prompt payment.</p>
      <p>If you have any questions about this payment or your receipt, please contact us.</p>
      <p>Thank you for choosing our services.</p>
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
      console.log('[Payment Email] Creating email transporter...')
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
        subject: `Payment Receipt ${paymentRef} - Thank You`,
        text: emailBody,
        html: emailHtml,
      }

      console.log('[Payment Email] Sending email to:', email)
      const info = await transporter.sendMail(mailOptions)
      console.log('[Payment Email] Email sent successfully:', info.messageId)

      // Log the email to communications table for tracking
      try {
        const adminClient = getSupabaseAdminClient()
        await adminClient
          .from("communications")
          .insert([{
            type: 'email',
            subject: mailOptions.subject,
            recipient_email: email,
            recipient_name: clientName || 'Client',
            message_body: emailBody,
            reference_type: 'payment',
            reference_id: payment.id,
            sent_by: authUser?.id ?? null,
            status: 'sent',
            sent_at: new Date().toISOString(),
            smtp_message_id: info.messageId
          }])
        console.log('📧 Payment email logged to communications table')
      } catch (logError: any) {
        console.error('⚠️ Failed to log payment email to communications table:', logError)
        // Don't fail the entire request if logging fails
      }

      return NextResponse.json({
        success: true,
        message: `Payment receipt emailed to ${email} with view/download links`,
      })

    } catch (emailError: any) {
      console.error('[Payment Email] Error sending email:', emailError)

      return NextResponse.json({ 
        success: false, 
        error: "Failed to send email: " + emailError.message 
      }, { status: 500 })
    }

  } catch (error: any) {
    console.error("[Payment Email] Error:", error)
    return NextResponse.json({ success: false, error: error.message || "Failed to send email" }, { status: 500 })
  }
}
