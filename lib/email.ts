import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
})

interface Assignment {
  id: string
  request_type: string
  request_id: string
  assigned_to: string
  assigned_by: string
  instructions: string | null
  due_at: string | null
  assignee?: {
    full_name: string
    email: string
  }
  assigner?: {
    full_name: string
    email: string
  }
}

interface Approval {
  id: string
  type: string
  status: 'approved' | 'rejected'
  comments: string | null
  approver_name: string
  request_id: string
}

interface JCR {
  id: string
  jcr_number: string
  estimate_id: string
  client_name: string
  total_amount: number
  created_at: string
  prepared_by_name: string
}

/**
 * Send email notification when request/feedback is assigned
 */
export async function sendAssignmentEmail(
  assignment: Assignment,
  requestDetails: {
    title?: string
    clientName?: string
    priority?: string
    type: string
  }
) {
  try {
    const subject = `New Assignment: ${requestDetails.type} Request`
    
    const dueDate = assignment.due_at 
      ? new Date(assignment.due_at).toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })
      : 'No deadline set'

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #059669 0%, #f59e0b 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
    .details { background: white; padding: 15px; margin: 15px 0; border-left: 4px solid #059669; border-radius: 4px; }
    .button { display: inline-block; background: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 15px 0; }
    .footer { text-align: center; padding: 20px; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">New Assignment</h1>
      <p style="margin: 5px 0 0 0;">Quality Control Company Ltd - Marketing Department</p>
    </div>
    
    <div class="content">
      <p>Hello <strong>${assignment.assignee?.full_name || 'Team Member'}</strong>,</p>
      
      <p>You have been assigned to handle a <strong>${requestDetails.type}</strong> request.</p>
      
      <div class="details">
        <h3 style="margin-top: 0; color: #059669;">Request Details</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0;"><strong>Type:</strong></td>
            <td>${requestDetails.type}</td>
          </tr>
          ${requestDetails.clientName ? `
          <tr>
            <td style="padding: 8px 0;"><strong>Client:</strong></td>
            <td>${requestDetails.clientName}</td>
          </tr>
          ` : ''}
          ${requestDetails.priority ? `
          <tr>
            <td style="padding: 8px 0;"><strong>Priority:</strong></td>
            <td><span style="background: ${requestDetails.priority === 'high' ? '#ef4444' : requestDetails.priority === 'medium' ? '#f59e0b' : '#10b981'}; color: white; padding: 2px 8px; border-radius: 4px;">${requestDetails.priority.toUpperCase()}</span></td>
          </tr>
          ` : ''}
          <tr>
            <td style="padding: 8px 0;"><strong>Assigned By:</strong></td>
            <td>${assignment.assigner?.full_name || 'Marketing Head'}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0;"><strong>Due Date:</strong></td>
            <td>${dueDate}</td>
          </tr>
        </table>
      </div>
      
      ${assignment.instructions ? `
      <div class="details">
        <h3 style="margin-top: 0; color: #059669;">Instructions</h3>
        <p style="white-space: pre-wrap; margin: 0;">${assignment.instructions}</p>
      </div>
      ` : '<p><em>No specific instructions provided</em></p>'}
      
      <p>Please review and respond to this request at your earliest convenience.</p>
      
      <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://yourapp.com'}/dashboard/requests/${requestDetails.type.toLowerCase()}/${assignment.request_id}" class="button">
        View Request Details
      </a>
    </div>
    
    <div class="footer">
      <p>Quality Control Company Ltd<br>
      Marketing Department<br>
      This is an automated notification. Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
    `

    await transporter.sendMail({
      from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM}>`,
      to: assignment.assignee?.email,
      cc: 'marketing@qccgh.com',
      subject,
      html,
    })

    console.log(`[Email] Assignment notification sent to ${assignment.assignee?.email}`)
    return { success: true }
  } catch (error: any) {
    console.error('[Email] Failed to send assignment notification:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Send email notification when request is approved/rejected
 */
export async function sendApprovalEmail(
  approval: Approval,
  requestDetails: {
    title?: string
    requesterEmail: string
    requesterName: string
    type: string
  }
) {
  try {
    const isApproved = approval.status === 'approved'
    const subject = `${isApproved ? 'Approved' : 'Rejected'}: ${requestDetails.type} Request`
    
    const statusColor = isApproved ? '#10b981' : '#ef4444'
    const statusText = isApproved ? 'APPROVED' : 'REJECTED'

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: ${statusColor}; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
    .status-badge { background: ${statusColor}; color: white; padding: 8px 16px; border-radius: 6px; display: inline-block; font-weight: bold; }
    .details { background: white; padding: 15px; margin: 15px 0; border-left: 4px solid ${statusColor}; border-radius: 4px; }
    .button { display: inline-block; background: ${statusColor}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 15px 0; }
    .footer { text-align: center; padding: 20px; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">Request ${statusText}</h1>
      <p style="margin: 5px 0 0 0;">Quality Control Company Ltd - Marketing Department</p>
    </div>
    
    <div class="content">
      <p>Hello <strong>${requestDetails.requesterName}</strong>,</p>
      
      <p>Your <strong>${requestDetails.type}</strong> request has been reviewed.</p>
      
      <div style="text-align: center; margin: 20px 0;">
        <span class="status-badge">${statusText}</span>
      </div>
      
      <div class="details">
        <h3 style="margin-top: 0; color: ${statusColor};">Review Details</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0;"><strong>Request Type:</strong></td>
            <td>${requestDetails.type}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0;"><strong>Reviewed By:</strong></td>
            <td>${approval.approver_name}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0;"><strong>Status:</strong></td>
            <td>${statusText}</td>
          </tr>
        </table>
      </div>
      
      ${approval.comments ? `
      <div class="details">
        <h3 style="margin-top: 0; color: ${statusColor};">Comments from Reviewer</h3>
        <p style="white-space: pre-wrap; margin: 0;">${approval.comments}</p>
      </div>
      ` : ''}
      
      ${isApproved ? `
      <p>Your request has been approved and will proceed to the next stage.</p>
      ` : `
      <p>Your request was not approved. Please review the comments above and resubmit if necessary.</p>
      `}
      
      <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://yourapp.com'}/dashboard/requests/${requestDetails.type.toLowerCase()}/${approval.request_id}" class="button">
        View Request Details
      </a>
    </div>
    
    <div class="footer">
      <p>Quality Control Company Ltd<br>
      Marketing Department<br>
      This is an automated notification. Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
    `

    await transporter.sendMail({
      from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM}>`,
      to: requestDetails.requesterEmail,
      cc: 'marketing@qccgh.com',
      subject,
      html,
    })

    console.log(`[Email] Approval notification sent to ${requestDetails.requesterEmail}`)
    return { success: true }
  } catch (error: any) {
    console.error('[Email] Failed to send approval notification:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Send email notification when JCR is added to accounts module
 */
export async function sendJCRNotificationEmail(jcr: JCR, estimateDetails: { description?: string }) {
  try {
    const subject = `New JCR Added: ${jcr.jcr_number} - ${jcr.client_name}`
    
    const formattedAmount = new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: 'GHS',
    }).format(jcr.total_amount)

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
    .details { background: white; padding: 15px; margin: 15px 0; border-left: 4px solid #3b82f6; border-radius: 4px; }
    .amount { font-size: 24px; font-weight: bold; color: #3b82f6; margin: 10px 0; }
    .button { display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 15px 0; }
    .footer { text-align: center; padding: 20px; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">New JCR Added to Accounts</h1>
      <p style="margin: 5px 0 0 0;">Quality Control Company Ltd - Accounts Department</p>
    </div>
    
    <div class="content">
      <p>Hello <strong>Accounts Team</strong>,</p>
      
      <p>A new Job Completion Report (JCR) has been added to the system and requires your attention.</p>
      
      <div class="details">
        <h3 style="margin-top: 0; color: #3b82f6;">JCR Details</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0;"><strong>JCR Number:</strong></td>
            <td><strong>${jcr.jcr_number}</strong></td>
          </tr>
          <tr>
            <td style="padding: 8px 0;"><strong>Client:</strong></td>
            <td>${jcr.client_name}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0;"><strong>Estimate Reference:</strong></td>
            <td>${jcr.estimate_id}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0;"><strong>Total Amount:</strong></td>
            <td class="amount">${formattedAmount}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0;"><strong>Prepared By:</strong></td>
            <td>${jcr.prepared_by_name}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0;"><strong>Date Created:</strong></td>
            <td>${new Date(jcr.created_at).toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}</td>
          </tr>
        </table>
      </div>
      
      ${estimateDetails.description ? `
      <div class="details">
        <h3 style="margin-top: 0; color: #3b82f6;">Description</h3>
        <p style="white-space: pre-wrap; margin: 0;">${estimateDetails.description}</p>
      </div>
      ` : ''}
      
      <p>Please review this JCR and proceed with generating the invoice for the client.</p>
      
      <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://yourapp.com'}/dashboard/jcr/${jcr.id}" class="button">
        View JCR Details
      </a>
    </div>
    
    <div class="footer">
      <p>Quality Control Company Ltd<br>
      Accounts & Finance Department<br>
      This is an automated notification. Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
    `

    await transporter.sendMail({
      from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM}>`,
      to: 'accounts@qccgh.com',
      cc: 'marketing@qccgh.com',
      subject,
      html,
    })

    console.log(`[Email] JCR notification sent to accounts@qccgh.com`)
    return { success: true }
  } catch (error: any) {
    console.error('[Email] Failed to send JCR notification:', error)
    return { success: false, error: error.message }
  }
}

// Verify transporter configuration
export async function verifyEmailConfig() {
  try {
    await transporter.verify()
    console.log('[Email] SMTP connection verified successfully')
    return true
  } catch (error) {
    console.error('[Email] SMTP configuration error:', error)
    return false
  }
}
