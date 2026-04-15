import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdminClient } from '@/lib/supabase/server'
import { ClientPortalPDFGenerator } from '@/lib/client-portal-pdf-generator'

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const body = await request.json()
    const { type, data, client_info, created_by } = body

    if (!type || !data || !client_info) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: type, data, client_info' },
        { status: 400 }
      )
    }

    let pdfBuffer: Uint8Array
    let documentTitle: string
    let relatedNumber: string
    let amount: number
    let message: string

    // Generate PDF based on type
    switch (type) {
      case 'estimate':
        pdfBuffer = ClientPortalPDFGenerator.generateEstimatePDF(data)
        documentTitle = `Estimate ${data.jcr_number}`
        relatedNumber = data.jcr_number
        amount = data.final_amount
        message = 'Your service estimate has been approved and is ready for review.'
        break

      case 'invoice':
        pdfBuffer = ClientPortalPDFGenerator.generateInvoicePDF(data)
        documentTitle = `Invoice ${data.invoice_number}`
        relatedNumber = data.invoice_number
        amount = data.final_amount
        message = 'Your invoice has been generated and payment is due.'
        break

      case 'payment':
        pdfBuffer = ClientPortalPDFGenerator.generateReceiptPDF(data)
        documentTitle = `Payment Receipt ${data.receipt_number}`
        relatedNumber = data.receipt_number
        amount = data.amount_paid
        message = 'Payment received successfully. Thank you for your business!'
        break

      default:
        return NextResponse.json(
          { success: false, error: 'Invalid document type' },
          { status: 400 }
        )
    }

    // Store PDF in Supabase Storage
    const fileName = `${type}-${relatedNumber}-${Date.now()}.pdf`
    const filePath = `client-documents/${client_info.client_email}/${fileName}`

    const { data: uploadResult, error: uploadError } = await supabase.storage
      .from('client-documents')
      .upload(filePath, pdfBuffer, {
        contentType: 'application/pdf',
        cacheControl: '3600',
        upsert: false
      })

    if (uploadError) {
      console.error('PDF upload error:', uploadError)
      return NextResponse.json(
        { success: false, error: 'Failed to store PDF document' },
        { status: 500 }
      )
    }

    // Get public URL for the PDF
    const { data: urlData } = supabase.storage
      .from('client-documents')
      .getPublicUrl(filePath)

    // Create notification in database using the appropriate function
    let notificationResult
    
    switch (type) {
      case 'estimate':
        notificationResult = await supabase.rpc('create_estimate_notification', {
          p_estimate_id: data.id || crypto.randomUUID(),
          p_client_email: client_info.client_email,
          p_client_name: client_info.client_name,
          p_jcr_number: relatedNumber,
          p_amount: amount,
          p_created_by: created_by,
          p_message: message
        })
        break

      case 'invoice':
        notificationResult = await supabase.rpc('create_invoice_notification', {
          p_invoice_id: data.id || crypto.randomUUID(),
          p_client_email: client_info.client_email,
          p_client_name: client_info.client_name,
          p_invoice_number: relatedNumber,
          p_amount: amount,
          p_created_by: created_by,
          p_message: message
        })
        break

      case 'payment':
        notificationResult = await supabase.rpc('create_payment_notification', {
          p_payment_id: data.id || crypto.randomUUID(),
          p_client_email: client_info.client_email,
          p_client_name: client_info.client_name,
          p_receipt_number: relatedNumber,
          p_amount: amount,
          p_created_by: created_by,
          p_message: message
        })
        break

      default:
        return NextResponse.json(
          { success: false, error: 'Invalid notification type' },
          { status: 400 }
        )
    }

    if (!notificationResult || notificationResult.error) {
      console.error('Notification creation error:', notificationResult?.error)
      return NextResponse.json(
        { success: false, error: 'Failed to create notification' },
        { status: 500 }
      )
    }

    // Update the notification with the PDF URL
    const { error: updateError } = await supabase
      .from('client_notifications')
      .update({
        document_url: urlData.publicUrl,
        document_data: {
          file_path: filePath,
          file_size: pdfBuffer.length,
          generated_at: new Date().toISOString(),
          document_type: type,
          ...data
        }
      })
      .eq('id', notificationResult.data)

    if (updateError) {
      console.error('Notification update error:', updateError)
    }

    return NextResponse.json({
      success: true,
      data: {
        notification_id: notificationResult.data,
        document_url: urlData.publicUrl,
        document_title: documentTitle,
        file_path: filePath
      },
      message: `${documentTitle} has been generated and sent to client portal`
    })

  } catch (error: any) {
    console.error('PDF generation error:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

// Get client notifications
export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const { searchParams } = new URL(request.url)
    const clientEmail = searchParams.get('client_email')
    const type = searchParams.get('type')
    const limit = parseInt(searchParams.get('limit') || '20')

    if (!clientEmail) {
      return NextResponse.json(
        { success: false, error: 'client_email parameter is required' },
        { status: 400 }
      )
    }

    let query = supabase
      .from('client_notifications')
      .select('*')
      .eq('client_email', clientEmail)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (type) {
      query = query.eq('notification_type', type)
    }

    const { data: notifications, error } = await query

    if (error) {
      throw new Error(error.message)
    }

    return NextResponse.json({
      success: true,
      data: notifications || [],
      count: notifications?.length || 0
    })

  } catch (error: any) {
    console.error('Error fetching notifications:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
