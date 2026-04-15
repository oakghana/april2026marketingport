import { NextResponse } from 'next/server'
import nodemailer from 'nodemailer'

export async function GET() {
  try {
    // Create test transporter
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    })

    // Verify connection
    await transporter.verify()

    // Send test email
    const info = await transporter.sendMail({
      from: `"${process.env.SMTP_FROM_NAME || 'QCC System'}" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to: process.env.SMTP_USER, // Send to self for testing
      subject: '✅ SMTP Test - Email System Working',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
            <h1 style="margin: 0; font-size: 28px;">✅ Email Test Successful!</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px;">Your SMTP configuration is working correctly</p>
          </div>
          
          <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
            <h3 style="color: #111827;">SMTP Configuration Details:</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #6b7280;"><strong>SMTP Host:</strong></td>
                <td style="padding: 8px 0; color: #111827;">${process.env.SMTP_HOST}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280;"><strong>SMTP Port:</strong></td>
                <td style="padding: 8px 0; color: #111827;">${process.env.SMTP_PORT}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280;"><strong>SMTP User:</strong></td>
                <td style="padding: 8px 0; color: #111827;">${process.env.SMTP_USER}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280;"><strong>Secure:</strong></td>
                <td style="padding: 8px 0; color: #111827;">${process.env.SMTP_SECURE === 'true' ? 'Yes (SSL/TLS)' : 'No (STARTTLS)'}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280;"><strong>Test Time:</strong></td>
                <td style="padding: 8px 0; color: #111827;">${new Date().toLocaleString()}</td>
              </tr>
            </table>
            
            <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;">
              <p style="margin: 0; color: #065f46; font-size: 14px;">
                <strong>✓ Success!</strong> Your email system is configured correctly and ready to send notifications.
              </p>
            </div>
            
            <p style="color: #6b7280; font-size: 13px; margin: 20px 0 0 0;">
              This is a test email from QCC Marketing & Accounts Management System.
            </p>
          </div>
        </div>
      `,
    })

    return NextResponse.json({
      success: true,
      message: 'SMTP test successful! Email sent.',
      details: {
        messageId: info.messageId,
        accepted: info.accepted,
        rejected: info.rejected,
        smtp: {
          host: process.env.SMTP_HOST,
          port: process.env.SMTP_PORT,
          user: process.env.SMTP_USER,
          secure: process.env.SMTP_SECURE === 'true',
        },
      },
    })
  } catch (error: any) {
    console.error('[SMTP Test] Error:', error)
    return NextResponse.json(
      {
        success: false,
        message: 'SMTP test failed',
        error: error.message,
        details: {
          smtp: {
            host: process.env.SMTP_HOST,
            port: process.env.SMTP_PORT,
            user: process.env.SMTP_USER,
            secure: process.env.SMTP_SECURE === 'true',
            configured: !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD),
          },
        },
      },
      { status: 500 }
    )
  }
}
