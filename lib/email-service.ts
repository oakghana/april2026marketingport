import nodemailer from "nodemailer"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

interface EmailOptions {
  to: string
  subject: string
  html: string
}

export async function sendEmail(options: EmailOptions): Promise<boolean> {
  try {
    const adminSupabase = getSupabaseAdminClient()

    // Get SMTP settings
    const { data: smtpSettingsData } = await adminSupabase
      .from("system_settings")
      .select("value")
      .eq("key", "smtp")
      .single()

    if (!smtpSettingsData) {
      console.error("[Email Service] SMTP settings not configured")
      return false
    }

    const smtpSettings = JSON.parse(smtpSettingsData.value)

    if (!smtpSettings.smtp_host || !smtpSettings.smtp_username || !smtpSettings.smtp_password) {
      console.error("[Email Service] Incomplete SMTP configuration")
      return false
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      host: smtpSettings.smtp_host,
      port: parseInt(smtpSettings.smtp_port) || 587,
      secure: parseInt(smtpSettings.smtp_port) === 465,
      auth: {
        user: smtpSettings.smtp_username,
        pass: smtpSettings.smtp_password,
      },
    })

    // Send email
    const info = await transporter.sendMail({
      from: `"${smtpSettings.smtp_from_name || 'QCC Marketing'}" <${smtpSettings.smtp_from_email}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
    })

    console.log(`[Email Service] Email sent successfully to ${options.to}, Message ID: ${info.messageId}`)
    return true
  } catch (error: any) {
    console.error("[Email Service] Failed to send email:", error)
    return false
  }
}

export function getHODApprovalEmailHTML(data: {
  staffName: string
  requestType: "Meeting" | "Card" | "Pest Control"
  requestId: string
  hodName: string
  department: string
  approvalDate: string
}): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 28px;">✅ Request Approved!</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Your ${data.requestType} Request Has Been Approved</p>
      </div>
      
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
          Dear <strong>${data.staffName}</strong>,
        </p>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6;">
          We are pleased to inform you that your <strong>${data.requestType} Request</strong> has been approved by your Head of Department.
        </p>
        
        <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 25px 0;">
          <h3 style="margin: 0 0 15px 0; color: #1f2937; font-size: 18px;">📋 Approval Details</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Request Type:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.requestType} Request</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Request ID:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">#${data.requestId}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Approved By:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.hodName}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Department:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.department}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Approval Date:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.approvalDate}</td>
            </tr>
          </table>
        </div>
        
        <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #065f46; font-size: 14px;">
            <strong>✓ Next Step:</strong> Your request has been forwarded to the Marketing Head Office for processing and assignment.
          </p>
        </div>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6; margin-top: 25px;">
          You can track the progress of your request by logging into the QCC Marketing Portal and viewing your request details.
        </p>
        
        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard" 
             style="display: inline-block; background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600;">
            View My Requests
          </a>
        </div>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #6b7280; font-size: 13px; margin: 0;">
          If you have any questions about your request, please contact the Marketing team or your Head of Department.
        </p>
        
        <p style="color: #9ca3af; font-size: 12px; margin: 15px 0 0 0;">
          This is an automated notification from QCC Marketing & Accounts Management System.
        </p>
      </div>
    </div>
  `
}

export function getHODRejectionEmailHTML(data: {
  staffName: string
  requestType: "Meeting" | "Card" | "Pest Control"
  requestId: string
  hodName: string
  department: string
  rejectionDate: string
  reason?: string
}): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 28px;">❌ Request Not Approved</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Your ${data.requestType} Request Has Been Declined</p>
      </div>
      
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
          Dear <strong>${data.staffName}</strong>,
        </p>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6;">
          We regret to inform you that your <strong>${data.requestType} Request</strong> has not been approved by your Head of Department.
        </p>
        
        <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 25px 0;">
          <h3 style="margin: 0 0 15px 0; color: #1f2937; font-size: 18px;">📋 Request Details</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Request Type:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.requestType} Request</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Request ID:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">#${data.requestId}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Reviewed By:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.hodName}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Department:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.department}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Decision Date:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.rejectionDate}</td>
            </tr>
          </table>
        </div>
        
        ${
          data.reason
            ? `
        <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #991b1b; font-size: 14px;">
            <strong>Reason:</strong> ${data.reason}
          </p>
        </div>
        `
            : ""
        }
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6; margin-top: 25px;">
          If you believe this decision was made in error or would like to discuss this further, please contact your Head of Department directly.
        </p>
        
        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard" 
             style="display: inline-block; background: #6b7280; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600;">
            View My Requests
          </a>
        </div>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #9ca3af; font-size: 12px; margin: 0;">
          This is an automated notification from QCC Marketing & Accounts Management System.
        </p>
      </div>
    </div>
  `
}

export function getAccountActivationEmailHTML(data: {
  fullName?: string
  loginUrl: string
  supportEmail?: string
}): string {
  const safeName = data.fullName?.trim() || "there"
  return `
    <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; padding: 24px; background: #f9fafb;">
      <div style="background: linear-gradient(135deg, #0ea5e9 0%, #8b5cf6 100%); color: white; padding: 28px; border-radius: 12px 12px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 26px;">Your QCC Account Is Active!</h1>
        <p style="margin: 10px 0 0 0; font-size: 15px; opacity: 0.9;">You can now sign in and start using the marketing portal</p>
      </div>
      <div style="background: #ffffff; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px; padding: 32px;">
        <p style="font-size: 15px; color: #374151; margin-bottom: 16px;">Hello <strong>${safeName}</strong>,</p>
        <p style="font-size: 15px; color: #4b5563; line-height: 1.6;">
          Your administrator has activated your Quality Control Company (QCC) Marketing & Accounts Management account.
          You can sign in right away using the link below. If this is your first time logging in, please reset your password
          using the password reset email that was just sent to you.<br /><br />
          <strong>Tip:</strong> Check your spam or junk folder if you do not see the reset email within a few minutes.
        </p>
        <div style="text-align: center; margin: 28px 0;">
          <a href="${data.loginUrl}" style="display: inline-block; background: #0ea5e9; color: white; padding: 14px 36px; border-radius: 999px; text-decoration: none; font-weight: 600;">
            Go to Login
          </a>
        </div>
        <div style="background: #f1f5f9; padding: 18px; border-radius: 10px; margin-bottom: 24px;">
          <h3 style="margin: 0 0 12px 0; color: #0f172a; font-size: 16px;">Need Help Getting Started?</h3>
          <ul style="margin: 0; padding-left: 20px; color: #475569; font-size: 14px; line-height: 1.7;">
            <li>Use the same email address you registered with to sign in</li>
            <li>Click "Forgot password" on the login page anytime you need a new reset link</li>
            <li>Contact IT support if you believe this activation is in error</li>
          </ul>
        </div>
        <p style="font-size: 13px; color: #94a3b8; margin: 0;">
          ${data.supportEmail ? `Need assistance? Email <a href="mailto:${data.supportEmail}" style="color: #0ea5e9; text-decoration: none;">${data.supportEmail}</a>` : "This is an automated message from the QCC Marketing & Accounts Management System."}
        </p>
      </div>
    </div>
  `
}

export function getHOMarketingApprovalEmailHTML(data: {
  staffName: string
  estimateNumber: string
  requestId: string
  approvedBy: string
  approvalDate: string
  clientName?: string
  totalAmount?: string
}): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 28px;">✅ Estimate Approved!</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Your Marketing Estimate Has Been Approved by HO Marketing Head</p>
      </div>
      
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
          Dear <strong>${data.staffName}</strong>,
        </p>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6;">
          Great news! Your draft estimate has been approved by the <strong>Head Office Marketing Module Head</strong> and is now ready for the next step.
        </p>
        
        <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 25px 0;">
          <h3 style="margin: 0 0 15px 0; color: #1f2937; font-size: 18px;">📋 Estimate Details</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Estimate Number:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.estimateNumber}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Request ID:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">#${data.requestId}</td>
            </tr>
            ${data.clientName ? `
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Client:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.clientName}</td>
            </tr>` : ''}
            ${data.totalAmount ? `
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Total Amount:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">GHS ${data.totalAmount}</td>
            </tr>` : ''}
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Approved By:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.approvedBy}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Approval Date:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.approvalDate}</td>
            </tr>
          </table>
        </div>
        
        <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #065f46; font-size: 14px;">
            <strong>✓ Next Steps:</strong><br/>
            1. Add Job Completion Report (JCR) to the estimate<br/>
            2. Review all details are correct<br/>
            3. Click "Send to Accounts" to finalize and generate invoice
          </p>
        </div>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6; margin-top: 25px;">
          You can now proceed to add the Job Completion Report and send this estimate to the Accounts department for invoicing.
        </p>
        
        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/estimates/${data.estimateNumber}" 
             style="display: inline-block; background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600;">
            View Estimate
          </a>
        </div>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #6b7280; font-size: 13px; margin: 0;">
          If you have any questions, please contact the Head Office Marketing team.
        </p>
        
        <p style="color: #9ca3af; font-size: 12px; margin: 15px 0 0 0;">
          This is an automated notification from QCC Marketing & Accounts Management System.
        </p>
      </div>
    </div>
  `
}

export function getFeedbackThankYouEmailHTML(data: {
  submitterName: string
  feedbackType: string
  subject: string
  isAnonymous: boolean
}): string {
  return `
  <!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; padding: 30px 0; background: linear-gradient(135deg, #10b981 0%, #059669 100%);">
          <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">Thank You for Your Feedback!</h1>
        </div>
        
        <div style="background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); margin-top: -10px;">
          <p style="font-size: 16px; color: #374151; line-height: 1.6; margin-top: 0;">
            Dear ${data.isAnonymous ? 'Valued Customer' : data.submitterName},
          </p>
          
          <p style="font-size: 15px; color: #374151; line-height: 1.6;">
            Thank you for taking the time to share your feedback with us. We truly appreciate your input and want you to know that your voice matters.
          </p>

          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 25px 0;">
            <h3 style="color: #111827; margin-top: 0; font-size: 16px; font-weight: 600;">Your Feedback:</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 14px; width: 30%;"><strong>Type:</strong></td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.feedbackType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Subject:</strong></td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.subject}</td>
              </tr>
            </table>
          </div>

          <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; color: #065f46; font-size: 14px;">
              <strong>🔒 Your Privacy is Protected</strong><br/>
              ${data.isAnonymous 
                ? 'Your feedback has been submitted anonymously. Your identity will not be shared with anyone.' 
                : 'Your feedback is confidential and will only be reviewed by our Head Office Marketing team.'}
            </p>
          </div>
          
          <p style="font-size: 15px; color: #374151; line-height: 1.6;">
            Our Head Office Marketing team has been notified and will review your feedback carefully. We are committed to continuous improvement and your insights help us serve you better.
          </p>

          <p style="font-size: 15px; color: #374151; line-height: 1.6;">
            If your feedback requires a response, a member of our team will reach out to you directly.
          </p>
          
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
          
          <p style="color: #6b7280; font-size: 13px; margin: 0;">
            Thank you for helping us improve our services!
          </p>
          
          <p style="color: #9ca3af; font-size: 12px; margin: 15px 0 0 0;">
            This is an automated confirmation from QCC Marketing & Accounts Management System.
          </p>
        </div>
      </div>
    </body>
  </html>
  `
}

export function getFeedbackNotificationEmailHTML(data: {
  feedbackId: string
  submitterName: string
  submitterType: string
  feedbackType: string
  rating?: number
  subject: string
  message: string
  isAnonymous: boolean
  submittedAt: string
}): string {
  const ratingStars = data.rating ? '⭐'.repeat(data.rating) : 'Not rated'
  
  return `
  <!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; padding: 30px 0; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);">
          <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">New Customer Feedback</h1>
        </div>
        
        <div style="background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); margin-top: -10px;">
          <p style="font-size: 16px; color: #374151; line-height: 1.6; margin-top: 0;">
            A new feedback submission has been received and requires your review.
          </p>

          <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; color: #92400e; font-size: 14px;">
              <strong>⚠️ Confidential Information</strong><br/>
              This feedback is confidential. Please handle with care and maintain the submitter's privacy.
            </p>
          </div>

          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 25px 0;">
            <h3 style="color: #111827; margin-top: 0; font-size: 16px; font-weight: 600;">Feedback Details:</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 14px; width: 35%;"><strong>Feedback ID:</strong></td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px;">#${data.feedbackId.slice(0, 8)}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Submitted By:</strong></td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px;">
                  ${data.isAnonymous ? '<em>Anonymous Submission</em>' : data.submitterName}
                  <span style="background: #e0e7ff; color: #3730a3; padding: 2px 8px; border-radius: 12px; font-size: 12px; margin-left: 8px;">
                    ${data.submitterType.replace(/_/g, ' ').toUpperCase()}
                  </span>
                </td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Type:</strong></td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.feedbackType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Rating:</strong></td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px;">${ratingStars}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Subject:</strong></td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600;">${data.subject}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Submitted:</strong></td>
                <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.submittedAt}</td>
              </tr>
            </table>
          </div>

          <div style="background: #f9fafb; border: 1px solid #e5e7eb; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h4 style="color: #111827; margin-top: 0; font-size: 14px; font-weight: 600;">Message:</h4>
            <p style="color: #374151; font-size: 14px; line-height: 1.6; margin: 0; white-space: pre-wrap;">${data.message}</p>
          </div>
          
          <div style="text-align: center; margin-top: 30px;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/feedback/review" 
               style="display: inline-block; background: #3b82f6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600;">
              Review Feedback
            </a>
          </div>
          
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
          
          <p style="color: #6b7280; font-size: 13px; margin: 0;">
            Please review this feedback and take appropriate action if needed.
          </p>
          
          <p style="color: #9ca3af; font-size: 12px; margin: 15px 0 0 0;">
            This is an automated notification from QCC Marketing & Accounts Management System.
          </p>
        </div>
      </div>
    </body>
  </html>
  `
}
