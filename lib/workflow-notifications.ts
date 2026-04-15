import { sendEmail } from "./email-service"
import { getSupabaseAdminClient } from "./supabase/server"

/**
 * Workflow Email Notification Service
 * Sends automated emails when pest control requests move through workflow stages
 */

/**
 * Log email to database for tracking and debugging
 */
async function logEmail(params: {
  emailType: string
  recipientEmail: string
  recipientName: string
  subject: string
  emailBody: string
  status: 'sent' | 'failed' | 'pending'
  errorMessage?: string
  relatedEntityType?: string
  relatedEntityId?: string
  smtpMessageId?: string
}) {
  try {
    const supabase = getSupabaseAdminClient()
    await supabase.from('email_logs').insert({
      email_type: params.emailType,
      recipient_email: params.recipientEmail,
      recipient_name: params.recipientName,
      subject: params.subject,
      email_body: params.emailBody,
      status: params.status,
      error_message: params.errorMessage || null,
      related_entity_type: params.relatedEntityType || null,
      related_entity_id: params.relatedEntityId || null,
      smtp_message_id: params.smtpMessageId || null,
      sent_at: params.status === 'sent' ? new Date().toISOString() : null
    })
  } catch (error) {
    console.error('[Email Log] Failed to log email:', error)
    // Don't throw - logging failure shouldn't break email sending
  }
}

interface RequestEmailData {
  requestNumber: string
  clientName: string
  clientEmail: string
  businessName?: string
  serviceType: string
  location: string
  requestDate: string
  priority?: string
}

interface WorkflowEmailData extends RequestEmailData {
  currentStage: string
  nextStage?: string
  assignedTo?: string
  estimateNumber?: string
  invoiceNumber?: string
  amount?: number
  comments?: string
}

/**
 * Send confirmation email when a pest control request is submitted
 */
export async function sendRequestSubmittedEmail(data: RequestEmailData): Promise<boolean> {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 28px;">✅ Request Confirmation</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Your Pest Control Service Request Has Been Received</p>
      </div>
      
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
          Dear <strong>${data.clientName}</strong>,
        </p>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6;">
          Thank you for submitting your pest control service request. We have successfully received your request and our team will begin processing it shortly.
        </p>
        
        <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 25px 0;">
          <h3 style="margin: 0 0 15px 0; color: #1f2937; font-size: 18px;">📋 Request Details</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Request Number:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.requestNumber}</td>
            </tr>
            ${data.businessName ? `
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Business Name:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.businessName}</td>
            </tr>
            ` : ''}
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Service Type:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.serviceType}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Location:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.location}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Submitted On:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.requestDate}</td>
            </tr>
            ${data.priority ? `
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Priority:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.priority}</td>
            </tr>
            ` : ''}
          </table>
        </div>
        
        <div style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #1e40af; font-size: 14px;">
            <strong>📌 Current Status:</strong> Request Submitted
          </p>
          <p style="margin: 10px 0 0 0; color: #1e40af; font-size: 14px;">
            <strong>🔄 Next Step:</strong> Our marketing team will review and assign a specialist to your request.
          </p>
        </div>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6; margin-top: 25px;">
          You will receive email notifications as your request progresses through each stage of our workflow.
        </p>
        
        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard" 
             style="display: inline-block; background: #3b82f6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600;">
            Track Your Request
          </a>
        </div>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #6b7280; font-size: 13px; margin: 0;">
          <strong>Need help?</strong> Contact us at <a href="mailto:qualitycontrolcompanyltd@gmail.com" style="color: #3b82f6;">qualitycontrolcompanyltd@gmail.com</a>
        </p>
        
        <p style="color: #9ca3af; font-size: 12px; margin: 15px 0 0 0;">
          This is an automated notification from QCC Marketing & Accounts Management System.
        </p>
      </div>
    </div>
  `

  const subject = `Request Confirmed: ${data.requestNumber} - Pest Control Service`
  
  try {
    const result = await sendEmail({
      to: data.clientEmail,
      subject,
      html,
    })
    
    // Log successful email
    await logEmail({
      emailType: 'request_submitted',
      recipientEmail: data.clientEmail,
      recipientName: data.clientName,
      subject,
      emailBody: html,
      status: 'sent',
      relatedEntityType: 'pest_request',
      relatedEntityId: data.requestNumber,
    })
    
    return result
  } catch (error) {
    // Log failed email
    await logEmail({
      emailType: 'request_submitted',
      recipientEmail: data.clientEmail,
      recipientName: data.clientName,
      subject,
      emailBody: html,
      status: 'failed',
      errorMessage: error instanceof Error ? error.message : String(error),
      relatedEntityType: 'pest_request',
      relatedEntityId: data.requestNumber,
    })
    
    throw error
  }
}

/**
 * Send email when marketing team is assigned
 */
export async function sendMarketingAssignedEmail(data: WorkflowEmailData): Promise<boolean> {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 28px;">👥 Team Assigned</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">A Specialist Has Been Assigned to Your Request</p>
      </div>
      
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
          Dear <strong>${data.clientName}</strong>,
        </p>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6;">
          Good news! Your pest control request <strong>${data.requestNumber}</strong> has been assigned to one of our specialists who will work on creating a detailed estimate for your service.
        </p>
        
        <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 25px 0;">
          <h3 style="margin: 0 0 15px 0; color: #1f2937; font-size: 18px;">📋 Update Details</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Request Number:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.requestNumber}</td>
            </tr>
            ${data.assignedTo ? `
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Assigned To:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.assignedTo}</td>
            </tr>
            ` : ''}
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Service Type:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.serviceType}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Location:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.location}</td>
            </tr>
          </table>
        </div>
        
        <div style="background: #faf5ff; border-left: 4px solid #8b5cf6; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #6b21a8; font-size: 14px;">
            <strong>📌 Current Status:</strong> Marketing Team Assigned
          </p>
          <p style="margin: 10px 0 0 0; color: #6b21a8; font-size: 14px;">
            <strong>🔄 Next Step:</strong> Our specialist will assess your requirements and create a detailed service estimate.
          </p>
        </div>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6; margin-top: 25px;">
          You will be notified once the estimate is ready for your review.
        </p>
        
        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard" 
             style="display: inline-block; background: #8b5cf6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600;">
            Track Your Request
          </a>
        </div>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #6b7280; font-size: 13px; margin: 0;">
          <strong>Need help?</strong> Contact us at <a href="mailto:qualitycontrolcompanyltd@gmail.com" style="color: #8b5cf6;">qualitycontrolcompanyltd@gmail.com</a>
        </p>
        
        <p style="color: #9ca3af; font-size: 12px; margin: 15px 0 0 0;">
          This is an automated notification from QCC Marketing & Accounts Management System.
        </p>
      </div>
    </div>
  `

  return sendEmail({
    to: data.clientEmail,
    subject: `Team Assigned: ${data.requestNumber} - QCC Pest Control`,
    html,
  })
}

/**
 * Send email when estimate is created
 */
export async function sendEstimateCreatedEmail(data: WorkflowEmailData): Promise<boolean> {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 28px;">📊 Estimate Ready!</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Your Service Estimate Has Been Created</p>
      </div>
      
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
          Dear <strong>${data.clientName}</strong>,
        </p>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6;">
          Your service estimate is now ready! Our specialist has prepared a detailed estimate for your pest control service request.
        </p>
        
        <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 25px 0;">
          <h3 style="margin: 0 0 15px 0; color: #1f2937; font-size: 18px;">📋 Estimate Details</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Request Number:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.requestNumber}</td>
            </tr>
            ${data.estimateNumber ? `
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Estimate Number:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600; color: #10b981;">${data.estimateNumber}</td>
            </tr>
            ` : ''}
            ${data.amount ? `
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Estimated Amount:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600;">GHS ${data.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
            </tr>
            ` : ''}
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Service Type:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.serviceType}</td>
            </tr>
          </table>
        </div>
        
        <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #065f46; font-size: 14px;">
            <strong>📌 Current Status:</strong> Estimate Created
          </p>
          <p style="margin: 10px 0 0 0; color: #065f46; font-size: 14px;">
            <strong>🔄 Next Step:</strong> The estimate is under internal review and approval process.
          </p>
        </div>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6; margin-top: 25px;">
          Once the estimate is approved by our management team, you will receive the detailed estimate document for your review and approval.
        </p>
        
        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard" 
             style="display: inline-block; background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600;">
            View Estimate Status
          </a>
        </div>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #6b7280; font-size: 13px; margin: 0;">
          <strong>Need help?</strong> Contact us at <a href="mailto:qualitycontrolcompanyltd@gmail.com" style="color: #10b981;">qualitycontrolcompanyltd@gmail.com</a>
        </p>
        
        <p style="color: #9ca3af; font-size: 12px; margin: 15px 0 0 0;">
          This is an automated notification from QCC Marketing & Accounts Management System.
        </p>
      </div>
    </div>
  `

  return sendEmail({
    to: data.clientEmail,
    subject: `Estimate Ready: ${data.estimateNumber || data.requestNumber} - QCC Pest Control`,
    html,
  })
}

/**
 * Send email when estimate is approved
 */
export async function sendEstimateApprovedEmail(data: WorkflowEmailData): Promise<boolean> {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #14b8a6 0%, #0d9488 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 28px;">✅ Estimate Approved!</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Your Service Estimate Has Been Approved</p>
      </div>
      
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
          Dear <strong>${data.clientName}</strong>,
        </p>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6;">
          Great news! Your service estimate has been approved by our management team. The detailed estimate document will be sent to you shortly.
        </p>
        
        <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 25px 0;">
          <h3 style="margin: 0 0 15px 0; color: #1f2937; font-size: 18px;">📋 Approval Details</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Request Number:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.requestNumber}</td>
            </tr>
            ${data.estimateNumber ? `
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Estimate Number:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600; color: #14b8a6;">${data.estimateNumber}</td>
            </tr>
            ` : ''}
            ${data.amount ? `
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Approved Amount:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600;">GHS ${data.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
            </tr>
            ` : ''}
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Service Type:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.serviceType}</td>
            </tr>
          </table>
        </div>
        
        <div style="background: #f0fdfa; border-left: 4px solid #14b8a6; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #0f766e; font-size: 14px;">
            <strong>📌 Current Status:</strong> Estimate Approved
          </p>
          <p style="margin: 10px 0 0 0; color: #0f766e; font-size: 14px;">
            <strong>🔄 Next Step:</strong> You will receive the official estimate document for your review. Upon your acceptance, we will proceed with service delivery.
          </p>
        </div>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6; margin-top: 25px;">
          Please review the estimate carefully. If you have any questions or need modifications, feel free to contact us.
        </p>
        
        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard" 
             style="display: inline-block; background: #14b8a6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600;">
            View Estimate
          </a>
        </div>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #6b7280; font-size: 13px; margin: 0;">
          <strong>Need help?</strong> Contact us at <a href="mailto:qualitycontrolcompanyltd@gmail.com" style="color: #14b8a6;">qualitycontrolcompanyltd@gmail.com</a>
        </p>
        
        <p style="color: #9ca3af; font-size: 12px; margin: 15px 0 0 0;">
          This is an automated notification from QCC Marketing & Accounts Management System.
        </p>
      </div>
    </div>
  `

  return sendEmail({
    to: data.clientEmail,
    subject: `Estimate Approved: ${data.estimateNumber || data.requestNumber} - QCC Pest Control`,
    html,
  })
}

/**
 * Send email when invoice is generated
 */
export async function sendInvoiceGeneratedEmail(data: WorkflowEmailData): Promise<boolean> {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 28px;">📄 Invoice Generated</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Your Service Invoice Is Ready</p>
      </div>
      
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
          Dear <strong>${data.clientName}</strong>,
        </p>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6;">
          Your invoice has been generated and is ready for payment. Please find the invoice details below.
        </p>
        
        <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 25px 0;">
          <h3 style="margin: 0 0 15px 0; color: #1f2937; font-size: 18px;">📋 Invoice Details</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Request Number:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.requestNumber}</td>
            </tr>
            ${data.invoiceNumber ? `
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Invoice Number:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600; color: #f59e0b;">${data.invoiceNumber}</td>
            </tr>
            ` : ''}
            ${data.amount ? `
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Total Amount:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600; font-size: 18px;">GHS ${data.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
            </tr>
            ` : ''}
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Service Type:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.serviceType}</td>
            </tr>
          </table>
        </div>
        
        <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #92400e; font-size: 14px;">
            <strong>📌 Current Status:</strong> Invoice Generated - Payment Pending
          </p>
          <p style="margin: 10px 0 0 0; color: #92400e; font-size: 14px;">
            <strong>🔄 Next Step:</strong> Please proceed with payment to complete your service request.
          </p>
        </div>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6; margin-top: 25px;">
          The complete invoice document with payment instructions will be sent to you in a separate email.
        </p>
        
        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard" 
             style="display: inline-block; background: #f59e0b; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600;">
            View Invoice
          </a>
        </div>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #6b7280; font-size: 13px; margin: 0;">
          <strong>Need help?</strong> Contact us at <a href="mailto:qualitycontrolcompanyltd@gmail.com" style="color: #f59e0b;">qualitycontrolcompanyltd@gmail.com</a>
        </p>
        
        <p style="color: #9ca3af; font-size: 12px; margin: 15px 0 0 0;">
          This is an automated notification from QCC Marketing & Accounts Management System.
        </p>
      </div>
    </div>
  `

  return sendEmail({
    to: data.clientEmail,
    subject: `Invoice Generated: ${data.invoiceNumber || data.requestNumber} - QCC Pest Control`,
    html,
  })
}

/**
 * Send email when payment is received
 */
export async function sendPaymentReceivedEmail(data: WorkflowEmailData): Promise<boolean> {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 28px;">✅ Payment Received!</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Thank You for Your Payment</p>
      </div>
      
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
          Dear <strong>${data.clientName}</strong>,
        </p>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6;">
          We have successfully received your payment. Thank you for choosing QCC Pest Control Services!
        </p>
        
        <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 25px 0;">
          <h3 style="margin: 0 0 15px 0; color: #1f2937; font-size: 18px;">📋 Payment Details</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Request Number:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.requestNumber}</td>
            </tr>
            ${data.invoiceNumber ? `
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Invoice Number:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.invoiceNumber}</td>
            </tr>
            ` : ''}
            ${data.amount ? `
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Amount Paid:</strong></td>
              <td style="padding: 8px 0; color: #10b981; font-size: 14px; font-weight: 600; font-size: 18px;">GHS ${data.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
            </tr>
            ` : ''}
            <tr>
              <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Service Type:</strong></td>
              <td style="padding: 8px 0; color: #111827; font-size: 14px;">${data.serviceType}</td>
            </tr>
          </table>
        </div>
        
        <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #065f46; font-size: 14px;">
            <strong>✅ Status:</strong> Payment Received - Request Complete
          </p>
          <p style="margin: 10px 0 0 0; color: #065f46; font-size: 14px;">
            <strong>📧 Receipt:</strong> Your official payment receipt will be sent to you in a separate email.
          </p>
        </div>
        
        <p style="font-size: 15px; color: #374151; line-height: 1.6; margin-top: 25px;">
          Your request has been successfully completed. We appreciate your business and look forward to serving you again in the future.
        </p>
        
        <div style="background: #fef3c7; border-radius: 8px; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #92400e; font-size: 14px; text-align: center;">
            <strong>⭐ Rate Your Experience</strong><br>
            We'd love to hear your feedback about our service!
          </p>
        </div>
        
        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard" 
             style="display: inline-block; background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600;">
            View Receipt
          </a>
        </div>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #6b7280; font-size: 13px; margin: 0;">
          <strong>Need help?</strong> Contact us at <a href="mailto:qualitycontrolcompanyltd@gmail.com" style="color: #10b981;">qualitycontrolcompanyltd@gmail.com</a>
        </p>
        
        <p style="color: #9ca3af; font-size: 12px; margin: 15px 0 0 0;">
          This is an automated notification from QCC Marketing & Accounts Management System.
        </p>
      </div>
    </div>
  `

  return sendEmail({
    to: data.clientEmail,
    subject: `Payment Received: ${data.invoiceNumber || data.requestNumber} - Thank You!`,
    html,
  })
}

/**
 * Main function to send workflow stage notification
 */
export async function sendWorkflowStageNotification(
  stage: string,
  data: WorkflowEmailData
): Promise<boolean> {
  console.log(`[Workflow Notifications] Sending ${stage} notification to ${data.clientEmail}`)

  try {
    let result = false

    switch (stage.toLowerCase()) {
      case "request_submitted":
      case "pest_request_created":
        result = await sendRequestSubmittedEmail(data)
        break

      case "marketing_assigned":
      case "team_assigned":
        result = await sendMarketingAssignedEmail(data)
        break

      case "estimate_created":
      case "estimate_pending":
        result = await sendEstimateCreatedEmail(data)
        break

      case "estimate_approved":
      case "hod_approved":
      case "director_approved":
        result = await sendEstimateApprovedEmail(data)
        break

      case "invoice_generated":
      case "invoice_raised":
        result = await sendInvoiceGeneratedEmail(data)
        break

      case "payment_received":
      case "payment_completed":
        result = await sendPaymentReceivedEmail(data)
        break

      default:
        console.log(`[Workflow Notifications] No email template for stage: ${stage}`)
        return false
    }

    if (result) {
      console.log(`[Workflow Notifications] ✅ Successfully sent ${stage} notification`)
    } else {
      console.log(`[Workflow Notifications] ❌ Failed to send ${stage} notification`)
    }

    return result
  } catch (error) {
    console.error(`[Workflow Notifications] Error sending ${stage} notification:`, error)
    return false
  }
}
