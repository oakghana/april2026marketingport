import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import nodemailer from "nodemailer"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  console.log('📧 Send estimate email API called')
  try {
    const {
      estimate_id,
      client_email,
      client_name,
      subject,
      message,
      include_estimate_details = true
    } = await request.json()
    
    console.log('📧 Request params:', { estimate_id, client_email, client_name, subject })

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

    // Get estimate details
    const { data: estimateData, error: estimateError } = await adminClient
      .from("estimates_table")
      .select(`
        id,
        jcr_number,
        estimate_number,
        client_id,
        total_amount,
        discount_percentage,
        commission_percentage,
        created_at,
        pest_request_id
      `)
      .eq("id", estimate_id)
      .single()
    
    if (estimateError) {
      console.error("[Send Estimate] Estimate lookup failed", {
        estimate_id,
        estimateError,
      })
    }

    let estimate = estimateData

    if (!estimate) {
      const { data: estimateByNumber, error: estimateNumberError } = await adminClient
        .from("estimates_table")
        .select(`
          id,
          jcr_number,
          estimate_number,
          client_id,
          total_amount,
          discount_percentage,
          commission_percentage,
          created_at,
          pest_request_id
        `)
        .eq("estimate_number", estimate_id)
        .single()

      if (estimateByNumber) {
        console.warn("[Send Estimate] Fetched estimate by estimate_number fallback", {
          estimate_number: estimate_id,
        })
        estimate = estimateByNumber
      } else {
        console.error("[Send Estimate] Fallback lookup by estimate_number failed", {
          estimate_number: estimate_id,
          estimateNumberError,
        })
      }
    }

    if (!estimate) {
      return NextResponse.json({ error: "Estimate not found" }, { status: 404 })
    }

    // Get client data
    let clientData = null
    if (estimate.client_id) {
      const { data: client } = await adminClient
        .from("clients")
        .select("id, name, email, phone")
        .eq("id", estimate.client_id)
        .single()
      clientData = client
    }

    // Get pest request data
    let pestRequestData = null
    if (estimate.pest_request_id) {
      const { data: request } = await adminClient
        .from("pest_requests")
        .select(`
          id,
          client_id,
          custom_client_name,
          requester_email,
          location_id
        `)
        .eq("id", estimate.pest_request_id)
        .single()
      pestRequestData = request
      
      // If no client from estimate, try to get from pest request
      if (!clientData && request?.client_id) {
        const { data: client } = await adminClient
          .from("clients")
          .select("id, name, email, phone")
          .eq("id", request.client_id)
          .single()
        clientData = client
      }
    }

    // Determine display names
    const finalClientName = client_name || clientData?.name || pestRequestData?.custom_client_name || "Valued Client"
    const finalClientEmail = client_email || clientData?.email || pestRequestData?.requester_email || ""

    if (!finalClientEmail) {
      return NextResponse.json({ error: "Client email is required" }, { status: 400 })
    }

  // Normalise numeric fields to avoid runtime errors when Postgres returns strings
  const totalAmount = Number(estimate.total_amount ?? 0)
  const discountPercentage = Number(estimate.discount_percentage ?? 0)
  const commissionPercentage = Number(estimate.commission_percentage ?? 0)

  // Build email content
  let emailBody = message + "\n\n"
    
  if (include_estimate_details) {
      emailBody += `
========================================
ESTIMATE DETAILS
========================================

JCR Number: ${estimate.jcr_number}
Client: ${finalClientName}
Date: ${new Date(estimate.created_at).toLocaleDateString()}

========================================
COST BREAKDOWN
========================================

Base Amount: GHS ${totalAmount.toFixed(2)}
`
      
      if (discountPercentage > 0) {
        const discount = totalAmount * (discountPercentage / 100)
        emailBody += `Less Discount (${discountPercentage}%): -GHS ${discount.toFixed(2)}\n`
      }
      
      if (commissionPercentage > 0) {
        const baseAfterDiscount = totalAmount * (1 - discountPercentage / 100)
        const commission = baseAfterDiscount * (commissionPercentage / 100)
        emailBody += `Add Commission (${commissionPercentage}%): +GHS ${commission.toFixed(2)}\n`
      }
      
      // Calculate final total
      const discount = totalAmount * (discountPercentage / 100)
      const afterDiscount = totalAmount - discount
      const commission = afterDiscount * (commissionPercentage / 100)
      // Tax Exclusive Total is afterDiscount + commission
      const taxExclusive = afterDiscount + commission
      const nhil = Number((taxExclusive * 0.025).toFixed(2))
      const getfund = Number((taxExclusive * 0.025).toFixed(2))
      const vat = Number((taxExclusive * 0.15).toFixed(2))
      const totalTax = Number((nhil + getfund + vat).toFixed(2))
      const grandTotal = Number((taxExclusive + totalTax).toFixed(2))
      
      emailBody += `
Tax Exclusive Total: GHS ${taxExclusive.toFixed(2)}
NHIL (2.5%): GHS ${nhil.toFixed(2)}
GETFund (2.5%): GHS ${getfund.toFixed(2)}
VAT (15%): GHS ${vat.toFixed(2)}
Total Tax (20%): GHS ${totalTax.toFixed(2)}

TOTAL TAX INCLUSIVE: GHS ${grandTotal.toFixed(2)}
`

      emailBody += `
========================================

Thank you for choosing our services!

Best regards,
Quality Control Company Limited (QCCOBOD)
P.O BOX M54, ACCRA
www.qccgh.com / info@qccgh.com
GA-105-8378 / +233-571-461-114
`
    }

    // Update estimate to mark as sent
    await adminClient
      .from("estimates_table")
      .update({ 
        updated_at: new Date().toISOString()
      })
      .eq("id", estimate_id)

    // Generate estimate view links (no PDF attachment needed - use links instead)
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qccmarketingapp.com'
    const estimateViewLink = `${baseUrl}/dashboard/estimates/view/${estimate_id}`
    const estimatePdfLink = `${baseUrl}/api/pest-control-estimates/${estimate_id}/pdf`
    
    // Add links to email body
    emailBody += `

========================================
ACCESS YOUR ESTIMATE
========================================

You can view or download your estimate using the links below:

🔗 View Estimate: ${estimateViewLink}
📄 Download PDF: ${estimatePdfLink}

========================================
`

    // Send email with nodemailer
    try {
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

      // Build modern, clean HTML email template
      const emailHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Estimate ${estimate.jcr_number} - Quality Control Company Limited</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
      line-height: 1.6; 
      color: #323130; 
      background-color: #f3f2f1; 
    }
    .email-container { 
      max-width: 700px; 
      margin: 20px auto; 
      background: white; 
      border-radius: 8px; 
      box-shadow: 0 4px 12px rgba(0,0,0,0.08);
      overflow: hidden;
    }
    .email-header { 
      background: linear-gradient(135deg, #0078d4 0%, #106ebe 100%); 
      color: white; 
      padding: 30px 40px; 
      text-align: center; 
    }
    .company-logo { 
      font-size: 24px; 
      font-weight: 700; 
      margin-bottom: 10px; 
      letter-spacing: -0.5px;
    }
    .estimate-title { 
      font-size: 18px; 
      font-weight: 400; 
      opacity: 0.95; 
    }
    .email-body { 
      padding: 28px 30px; 
    }
    .greeting { 
      font-size: 15px; 
      margin-bottom: 16px; 
      color: #323130;
    }
    .message-content { 
      background: #faf9f8; 
      padding: 18px; 
      border-radius: 6px; 
      margin: 16px 0; 
      border-left: 4px solid #0078d4;
    }
    .estimate-details { 
      background: white; 
      border: 1px solid #edebe9; 
      border-radius: 6px; 
      margin: 18px 0; 
      overflow: hidden;
    }
    .estimate-header { 
      background: #f8f7f6; 
      padding: 12px 20px; 
      border-bottom: 1px solid #edebe9; 
      font-weight: 600; 
      color: #323130;
    }
    .estimate-content { 
      padding: 18px 20px; 
    }
    .detail-row { 
      display: flex; 
      justify-content: space-between; 
      padding: 6px 0; 
      border-bottom: 1px solid #f8f7f6;
    }
    .detail-row:last-child { 
      border-bottom: none; 
      font-weight: 600; 
      padding-top: 12px; 
      margin-top: 12px; 
      border-top: 2px solid #0078d4;
    }
    .detail-label { 
      color: #605e5c; 
    }
    .detail-value { 
      font-weight: 500; 
      color: #323130;
    }
    .action-buttons { 
      text-align: center; 
      margin: 20px 0; 
      padding: 18px; 
      background: #faf9f8; 
      border-radius: 6px;
    }
    .btn { 
      display: inline-block; 
      padding: 14px 28px; 
      margin: 8px 12px; 
      text-decoration: none; 
      border-radius: 4px; 
      font-weight: 600; 
      font-size: 14px; 
      transition: all 0.2s;
      border: none;
    }
    .btn-primary { 
      background: #0078d4; 
      color: white; 
    }
    .btn-primary:hover { 
      background: #106ebe; 
    }
    .btn-secondary { 
      background: white; 
      color: #0078d4; 
      border: 2px solid #0078d4;
    }
    .btn-secondary:hover { 
      background: #f8f7f6; 
    }
    .additional-info { 
      background: #e1f5fe; 
      border: 1px solid #b3e5fc; 
      border-radius: 6px; 
      padding: 16px; 
      margin: 18px 0; 
    }
    .info-title { 
      font-weight: 600; 
      color: #01579b; 
      margin-bottom: 8px;
    }
    .info-text { 
      color: #0277bd; 
      font-size: 14px;
    }
    .footer { 
      background: #323130; 
      color: white; 
      padding: 24px 30px 20px; 
      text-align: center; 
    }
    .company-info { 
      margin-bottom: 16px; 
    }
    .company-name { 
      font-size: 18px; 
      font-weight: 600; 
      margin-bottom: 8px;
    }
    .contact-info { 
      font-size: 14px; 
      opacity: 0.9; 
      line-height: 1.5;
    }
    .footer-note { 
      font-size: 12px; 
      opacity: 0.7; 
      margin-top: 16px; 
      padding-top: 16px; 
      border-top: 1px solid #484644;
    }
    @media (max-width: 600px) {
      .email-container { margin: 10px; }
      .email-header, .email-body, .footer { padding: 20px; }
      .btn { display: block; margin: 8px 0; }
    }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="email-header">
      <div class="company-logo">QUALITY CONTROL COMPANY LIMITED</div>
      <div class="estimate-title">Service Estimate ${estimate.jcr_number}</div>
    </div>
    
    <div class="email-body">
      <div class="greeting">
        Dear ${finalClientName},
      </div>
      
      <div class="message-content">
        ${message.replace(/\n/g, '<br>')}
      </div>
      
      ${include_estimate_details ? `
      <div class="estimate-details">
        <div class="estimate-header">
          📋 Estimate Details - ${estimate.jcr_number}
        </div>
        <div class="estimate-content">
          <div class="detail-row">
            <span class="detail-label">JCR Number:</span>
            <span class="detail-value">${estimate.jcr_number}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Client Name:</span>
            <span class="detail-value">${finalClientName}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Date Prepared:</span>
            <span class="detail-value">${new Date(estimate.created_at).toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Base Amount:</span>
            <span class="detail-value">GHS ${totalAmount.toFixed(2)}</span>
          </div>
          ${discountPercentage > 0 ? `
          <div class="detail-row">
            <span class="detail-label">Discount (${discountPercentage}%):</span>
            <span class="detail-value" style="color: #d83b01;">-GHS ${(totalAmount * (discountPercentage / 100)).toFixed(2)}</span>
          </div>
          ` : ''}
          ${commissionPercentage > 0 ? `
          <div class="detail-row">
            <span class="detail-label">Commission (${commissionPercentage}%):</span>
            <span class="detail-value" style="color: #107c10;">+GHS ${(totalAmount * (1 - discountPercentage / 100) * (commissionPercentage / 100)).toFixed(2)}</span>
          </div>
          ` : ''}
          <div class="detail-row">
            <span class="detail-label">Tax Exclusive Total (A):</span>
            <span class="detail-value">GHS ${(totalAmount - (totalAmount * (discountPercentage / 100)) + (totalAmount * (1 - discountPercentage / 100) * (commissionPercentage / 100))).toFixed(2)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">NHIL (2.5%) (B):</span>
            <span class="detail-value">GHS ${((totalAmount - (totalAmount * (discountPercentage / 100)) + (totalAmount * (1 - discountPercentage / 100) * (commissionPercentage / 100))) * 0.025).toFixed(2)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">GETFund (2.5%) (C):</span>
            <span class="detail-value">GHS ${((totalAmount - (totalAmount * (discountPercentage / 100)) + (totalAmount * (1 - discountPercentage / 100) * (commissionPercentage / 100))) * 0.025).toFixed(2)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">VAT (15%) (D):</span>
            <span class="detail-value">GHS ${((totalAmount - (totalAmount * (discountPercentage / 100)) + (totalAmount * (1 - discountPercentage / 100) * (commissionPercentage / 100))) * 0.15).toFixed(2)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Total Tax (20%):</span>
            <span class="detail-value">GHS ${((totalAmount - (totalAmount * (discountPercentage / 100)) + (totalAmount * (1 - discountPercentage / 100) * (commissionPercentage / 100))) * 0.20).toFixed(2)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label" style="font-size: 16px;">TOTAL TAX INCLUSIVE:</span>
            <span class="detail-value" style="font-size: 16px; color: #0078d4;">GHS ${((totalAmount - (totalAmount * (discountPercentage / 100)) + (totalAmount * (1 - discountPercentage / 100) * (commissionPercentage / 100))) * 1.20).toFixed(2)}</span>
          </div>
        </div>
      </div>
      ` : ''}
      
      <div class="action-buttons">
        <h3 style="margin-bottom: 16px; color: #323130;">📄 View Your Estimate</h3>
        <a href="${estimateViewLink}" class="btn btn-primary">� View Online</a>
        <a href="${estimatePdfLink}" class="btn btn-secondary">� Download PDF</a>
      </div>
      
      <div class="additional-info">
        <div class="info-title">💡 What's Next?</div>
        <div class="info-text">
          • Review the estimate details above<br>
          • Use the links to view or download a copy<br>
          • Contact us if you have any questions<br>
          • We'll proceed once you approve this estimate
        </div>
      </div>
      
      <div style="text-align: center; margin-top: 20px; padding: 16px; background: #f8f7f6; border-radius: 6px;">
        <p style="color: #605e5c; font-size: 13px; margin-bottom: 6px;">
          Thank you for choosing Quality Control Company Limited
        </p>
        <p style="color: #323130; font-weight: 500; font-size: 14px;">
          We look forward to serving you with excellence!
        </p>
      </div>
    </div>
    
    <div class="footer">
      <div class="company-info">
        <div class="company-name">QUALITY CONTROL COMPANY LIMITED</div>
        <div class="company-name" style="font-size: 14px; font-weight: 400;">(QCCOBOD)</div>
      </div>
      <div class="contact-info">
        📍 P.O BOX M54, ACCRA<br>
        🌐 www.qccgh.com<br>
        📧 info@qccgh.com<br>
        📞 +233-571-461-114<br>
        📋 GA-105-8378
      </div>
      <div class="footer-note">
        This is an automated message. Please do not reply directly to this email.<br>
        For questions, contact us at info@qccgh.com or call +233-571-461-114
      </div>
    </div>
  </div>
</body>
</html>
`

      // Email options
      const mailOptions = {
        from: `"${smtpConfig.smtp_from_name || 'QCC Marketing'}" <${smtpConfig.smtp_from_email}>`,
        to: finalClientEmail,
        subject: subject || `Estimate ${estimate.jcr_number} - ${finalClientName}`,
        text: emailBody,
        html: emailHtml,
      }

      console.log('📧 Sending email to:', finalClientEmail)
      const info = await transporter.sendMail(mailOptions)
      console.log('📧 Email sent successfully:', info.messageId)

      // Log the email to communications table for tracking
      try {
        await adminClient
          .from("communications")
          .insert([{
            type: 'email',
            subject: mailOptions.subject,
            recipient_email: finalClientEmail,
            recipient_name: finalClientName,
            message_body: emailBody,
            reference_type: 'estimate',
            reference_id: estimate.id,
            sent_by: authUser.id,
            status: 'sent',
            sent_at: new Date().toISOString(),
            smtp_message_id: info.messageId
          }])
        console.log('📧 Email logged to communications table')
      } catch (logError: any) {
        console.error('⚠️ Failed to log email to communications table:', logError)
        // Don't fail the entire request if logging fails
      }

      return NextResponse.json({
        success: true,
        message: "Estimate email sent successfully to client with view/download links"
      })

    } catch (emailError: any) {
      console.error('📧 Error sending email:', emailError)

      return NextResponse.json({
        success: false,
        error: "Failed to send email: " + emailError.message,
        message: "Email could not be sent. Please check SMTP settings."
      }, { status: 500 })
    }

  } catch (error: any) {
    console.error("Error sending estimate email:", error)
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
