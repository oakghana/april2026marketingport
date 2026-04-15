import { NextResponse } from 'next/server'
import { getSupabaseAdminClient } from '@/lib/supabase/server'
import { calculateInvoiceTotals, roundCurrency } from '@/lib/payment-calculations'

/**
 * POST /api/payments/momo/callback
 * Webhook endpoint for mobile money providers to notify payment status
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    console.log('[MOMO Callback] Received webhook:', body)

    const transactionId = body.transactionId || body.transaction_ref || body.reference || body.externalId
    const rawStatus = body.status || body.paymentStatus || body.transactionStatus || 'processing'
    const status = String(rawStatus).toLowerCase().includes('success') ? 'successful' : String(rawStatus).toLowerCase().includes('fail') ? 'failed' : String(rawStatus).toLowerCase().includes('cancel') ? 'cancelled' : 'processing'
    const reference = body.reference || body.financialTransactionId || body.requestId || null

    if (!transactionId) {
      return NextResponse.json(
        { success: false, error: 'Transaction ID required' },
        { status: 400 }
      )
    }

    const supabase = getSupabaseAdminClient()

    const { error: updateError } = await supabase
      .from('momo_transactions')
      .update({
        status,
        completed_at: status === 'successful' ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
        financial_transaction_id: reference,
        momo_response: body,
      })
      .eq('transaction_ref', transactionId)

    if (updateError) {
      console.error('[MOMO Callback] Error updating transaction:', updateError)
    }

    if (status === 'successful') {
      const { data: transaction } = await supabase
        .from('momo_transactions')
        .select('*')
        .eq('transaction_ref', transactionId)
        .maybeSingle()

      if (transaction) {
        await syncSuccessfulPayment(supabase, transaction)
        console.log('[MOMO Callback] Payment sync completed for:', transactionId)
      }
    }

    return NextResponse.json({ success: true, message: 'Callback processed' })
  } catch (error: any) {
    console.error('[MOMO Callback] Error:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}

/**
 * GET /api/payments/momo/callback
 * Handle GET requests (some providers use GET for callbacks)
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const transactionId = searchParams.get('transactionId') || searchParams.get('reference')
  const rawStatus = searchParams.get('status') || 'successful'
  const status = String(rawStatus).toLowerCase().includes('success') ? 'successful' : String(rawStatus).toLowerCase().includes('fail') ? 'failed' : String(rawStatus).toLowerCase().includes('cancel') ? 'cancelled' : 'processing'

  console.log('[MOMO Callback GET]:', { transactionId, status })

  if (!transactionId) {
    return NextResponse.json({ success: false, error: 'Transaction ID required' }, { status: 400 })
  }

  const supabase = getSupabaseAdminClient()
  await supabase
    .from('momo_transactions')
    .update({
      status,
      completed_at: status === 'successful' ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq('transaction_ref', transactionId)

  if (status === 'successful') {
    const { data: transaction } = await supabase
      .from('momo_transactions')
      .select('*')
      .eq('transaction_ref', transactionId)
      .maybeSingle()

    if (transaction) {
      await syncSuccessfulPayment(supabase, transaction)
    }
  }

  return NextResponse.json({ success: true, message: 'Callback processed' })
}

async function syncSuccessfulPayment(supabase: any, transaction: any) {
  try {
    const invoiceId = transaction.invoice_id || transaction.external_id || transaction.momo_response?.invoice_id
    const referenceNumber = transaction.transaction_ref || transaction.transaction_id

    if (!invoiceId || !referenceNumber) {
      console.warn('[MOMO Callback] Successful transaction is missing invoice linkage:', {
        transactionRef: transaction.transaction_ref,
        invoiceId,
      })
      return
    }

    const { data: existingPayment } = await supabase
      .from('payments')
      .select('id')
      .eq('reference_number', referenceNumber)
      .maybeSingle()

    if (!existingPayment) {
      const paymentNumber = `PAY-MOMO-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`

      const { error: paymentError } = await supabase.from('payments').insert({
        payment_number: paymentNumber,
        invoice_id: invoiceId,
        amount_paid: transaction.amount,
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'mobile_money',
        reference_number: referenceNumber,
        status: 'completed',
        processed_by: null,
      })

      if (paymentError) {
        console.error('[MOMO Callback] Error creating payment record:', paymentError)
        return
      }
    }

    const { data: invoice } = await supabase
      .from('invoices')
      .select('total_amount, subtotal, line_items, discount_percentage, discount_amount, commission_percentage, commission_amount')
      .eq('id', invoiceId)
      .maybeSingle()

    if (!invoice) {
      return
    }

    const { data: allPayments } = await supabase
      .from('payments')
      .select('amount, amount_paid')
      .eq('invoice_id', invoiceId)

    const totalPaid = roundCurrency(allPayments?.reduce((sum, p: any) => sum + (Number(p.amount_paid) || Number(p.amount) || 0), 0) || 0)
    const invoiceTotals = calculateInvoiceTotals(invoice)
    const invoiceTotal = invoiceTotals.totalInclusive || roundCurrency(invoice.total_amount)
    const newStatus = totalPaid >= invoiceTotal - 0.01 ? 'paid' : 'partially_paid'

    await supabase
      .from('invoices')
      .update({
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', invoiceId)
  } catch (error) {
    console.error('[MOMO Callback] Error syncing successful payment:', error)
  }
}
