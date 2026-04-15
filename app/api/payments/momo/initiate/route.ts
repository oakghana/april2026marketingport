import { NextResponse } from 'next/server'
import { MomoPaymentService } from '@/lib/momo/payment-service'
import { getSupabaseAdminClient } from '@/lib/supabase/server'
import { MomoProvider } from '@/lib/momo/config'
import { calculateInvoiceTotals, roundCurrency } from '@/lib/payment-calculations'

/**
 * POST /api/payments/momo/initiate
 * Initiate a mobile money payment for an invoice
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { invoiceId, phoneNumber, provider, customerEmail, customerName, amount } = body

    console.log('[MOMO API] Initiating payment:', { invoiceId, phoneNumber, provider })

    // Validate required fields
    if (!invoiceId || !phoneNumber) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: invoiceId and phoneNumber' },
        { status: 400 }
      )
    }

    // Get invoice details
    const supabase = getSupabaseAdminClient()
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select(`
        id,
        invoice_number,
        total_amount,
        subtotal,
        line_items,
        discount_percentage,
        discount_amount,
        commission_percentage,
        commission_amount,
        status,
        client:clients(name, email, phone)
      `)
      .eq('id', invoiceId)
      .single()

    if (invoiceError || !invoice) {
      console.error('[MOMO API] Invoice not found:', invoiceError)
      return NextResponse.json(
        { success: false, error: 'Invoice not found' },
        { status: 404 }
      )
    }

    // Check if invoice is already paid
    if (invoice.status === 'paid') {
      return NextResponse.json(
        { success: false, error: 'Invoice is already paid' },
        { status: 400 }
      )
    }

    // Calculate remaining balance
    const { data: existingPayments } = await supabase
      .from('payments')
      .select('amount, amount_paid')
      .eq('invoice_id', invoiceId)

    const totalPaid = roundCurrency(existingPayments?.reduce((sum, p: any) => sum + (Number(p.amount_paid) || Number(p.amount) || 0), 0) || 0)
    const invoiceTotal = calculateInvoiceTotals(invoice).totalInclusive || roundCurrency(invoice.total_amount)
    const remainingBalance = roundCurrency(Math.max(0, invoiceTotal - totalPaid))

    if (remainingBalance <= 0) {
      return NextResponse.json(
        { success: false, error: 'Invoice has no remaining balance' },
        { status: 400 }
      )
    }

    // Auto-detect provider if not specified
    let momoProvider: MomoProvider | null = provider || null
    if (!momoProvider) {
      const detectedProvider = MomoPaymentService.detectProvider(phoneNumber)
      if (!detectedProvider) {
        return NextResponse.json(
          { success: false, error: 'Could not detect mobile money provider from phone number' },
          { status: 400 }
        )
      }
      momoProvider = detectedProvider
    }

    const requestedAmount = amount ? roundCurrency(Math.min(Number(amount) || 0, remainingBalance)) : remainingBalance

    const { data: momoSettingRows } = await supabase
      .from('system_settings')
      .select('key, value')
      .eq('category', 'momo')
      .in('key', ['gateway_url', 'app_id', 'app_secret', 'app_reference'])

    const momoSettings = Object.fromEntries((momoSettingRows || []).map((row: any) => [row.key, row.value]))
    const hasGatewayFlow = Boolean(
      String(momoSettings.gateway_url || process.env.MOMO_API_BASE_URL || '').trim() &&
      String(momoSettings.app_id || process.env.MOMO_APP_ID || '').trim() &&
      String(momoSettings.app_secret || process.env.MOMO_APP_SECRET || '').trim() &&
      String(momoSettings.app_reference || process.env.MOMO_APP_REFERENCE || '').trim(),
    )
    const hasMtnDirectFlow = Boolean(process.env.MTN_MOMO_SUBSCRIPTION_KEY && process.env.MTN_MOMO_API_USER && process.env.MTN_MOMO_API_KEY)

    if (!hasGatewayFlow && (!hasMtnDirectFlow || momoProvider !== 'MTN')) {
      return NextResponse.json(
        {
          success: false,
          error: 'The live MoMo gateway is not fully configured yet. Save the Kowri gateway URL, App ID, App Reference, and App Secret in Admin Settings before sending phone prompts.',
        },
        { status: 503 }
      )
    }

    // Initialize payment service
    const paymentService = new MomoPaymentService(momoProvider)

    // Initiate payment
    const paymentResponse = await paymentService.initiatePayment({
      amount: requestedAmount,
      phoneNumber,
      provider: momoProvider,
      invoiceId: invoiceId.toString(),
      reference: invoice.invoice_number,
      description: `Payment for Invoice ${invoice.invoice_number}`,
      customerEmail: customerEmail || (invoice.client as any)?.email,
      customerName: customerName || (invoice.client as any)?.name,
    })

    if (!paymentResponse.success) {
      return NextResponse.json(
        { success: false, error: paymentResponse.message },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        transactionId: paymentResponse.transactionId,
        status: paymentResponse.status,
        message: paymentResponse.message,
        amount: requestedAmount,
        provider: momoProvider,
        phoneNumber: paymentResponse.phoneNumber,
        customerPhone: (invoice.client as any)?.phone || phoneNumber,
      },
    })
  } catch (error: any) {
    console.error('[MOMO API] Initiate payment error:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to initiate payment' },
      { status: 500 }
    )
  }
}
