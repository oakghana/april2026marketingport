import { NextResponse } from 'next/server'
import { getSupabaseAdminClient } from '@/lib/supabase/server'
import { generateInvoiceEmailWithMomo, generatePaymentLink } from '@/lib/email/invoice-with-momo-template'
import { MomoPaymentService } from '@/lib/momo/payment-service'
import { MomoProvider } from '@/lib/momo/config'
import nodemailer from 'nodemailer'

/**
 * POST /api/invoices/send-with-momo
 * Send invoice email with mobile money payment link
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { invoiceId, phoneNumber, provider, email } = body

    if (!invoiceId) {
      return NextResponse.json(
        { success: false, error: 'Invoice ID is required' },
        { status: 400 }
      )
    }

    console.log('[Send Invoice] Sending invoice with MOMO link:', invoiceId)

    // Get invoice details
    const supabase = getSupabaseAdminClient()
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select(`
        id,
        invoice_number,
        total_amount,
        due_date,
        status,
        line_items,
        client:clients(
          id,
          name,
          email,
          phone
        )
      `)
      .eq('id', invoiceId)
      .single()

    if (invoiceError || !invoice) {
      console.error('[Send Invoice] Invoice not found:', invoiceError)
      return NextResponse.json(
        { success: false, error: 'Invoice not found' },
        { status: 404 }
      )
    }

    const clientEmail = email || (invoice.client as any)?.email || ''
    const clientPhone = phoneNumber || (invoice.client as any)?.phone || ''

    // Generate payment link
    const paymentLink = generatePaymentLink(invoice.id.toString())

    // Extract services from line items
    const services = invoice.line_items
      ? invoice.line_items.map((item: any) => item.description || item.service_name || 'Service')
      : []

    const clientName = (invoice.client as any)?.name || 'Valued Customer'

    // First try sending a direct MoMo prompt if a phone number is available
    if (clientPhone) {
      try {
        const detectedProvider = (provider as MomoProvider) || MomoPaymentService.detectProvider(clientPhone)
        if (detectedProvider) {
          const paymentService = new MomoPaymentService(detectedProvider)
          const paymentResponse = await paymentService.initiatePayment({
            amount: Number(invoice.total_amount) || 0,
            phoneNumber: clientPhone,
            provider: detectedProvider,
            invoiceId: invoice.id.toString(),
            reference: invoice.invoice_number,
            description: `Payment for Invoice ${invoice.invoice_number}`,
            customerEmail: clientEmail || undefined,
            customerName: clientName,
          })

          if (paymentResponse.success) {
            return NextResponse.json({
              success: true,
              mode: 'prompt',
              message: `MoMo prompt sent successfully to ${clientPhone}`,
              paymentLink,
              transactionId: paymentResponse.transactionId,
              provider: detectedProvider,
            })
          }
        }
      } catch (promptError) {
        console.warn('[Send Invoice] Direct MoMo prompt failed, falling back to payment link:', promptError)
      }
    }

    // Generate email HTML
    const emailHtml = generateInvoiceEmailWithMomo({
      clientName,
      invoiceNumber: invoice.invoice_number,
      invoiceAmount: invoice.total_amount,
      dueDate: invoice.due_date,
      invoiceId: invoice.id.toString(),
      services,
      paymentLink,
    })

    let emailSent = false
    if (clientEmail && process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || 'smtp.gmail.com',
          port: parseInt(process.env.SMTP_PORT || '587'),
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD,
          },
        })

        await transporter.sendMail({
          from: process.env.SMTP_FROM || 'noreply@yourcompany.com',
          to: clientEmail,
          subject: `Invoice ${invoice.invoice_number} - Pay with Mobile Money`,
          html: emailHtml,
        })

        emailSent = true
        console.log('[Send Invoice] Email sent successfully to:', clientEmail)
      } catch (emailError) {
        console.warn('[Send Invoice] Email delivery failed, returning payment link instead:', emailError)
      }
    }

    // Update invoice to mark contact action as sent
    await supabase
      .from('invoices')
      .update({
        updated_at: new Date().toISOString(),
      })
      .eq('id', invoiceId)

    return NextResponse.json({
      success: true,
      mode: emailSent ? 'email-link' : 'link-only',
      message: emailSent
        ? `Payment link sent to ${clientEmail}${clientPhone ? ` and ready for ${clientPhone}` : ''}`
        : 'Secure payment link generated successfully',
      paymentLink,
    })
  } catch (error: any) {
    console.error('[Send Invoice] Error:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to send invoice' },
      { status: 500 }
    )
  }
}
