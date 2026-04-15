import { NextResponse } from 'next/server'
import { getSupabaseAdminClient } from '@/lib/supabase/server'
import { calculateInvoiceTotals, roundCurrency } from '@/lib/payment-calculations'

/**
 * GET /api/payments/momo/status?transactionId=xxx
 * Check the status of a mobile money payment
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const transactionId = searchParams.get('transactionId')

    if (!transactionId) {
      return NextResponse.json(
        { success: false, error: 'Transaction ID is required' },
        { status: 400 }
      )
    }

    console.log('[MOMO API] Checking status for:', transactionId)

    const supabase = getSupabaseAdminClient()
    const { data: transaction, error } = await supabase
      .from('momo_transactions')
      .select('*')
      .eq('transaction_ref', transactionId)
      .maybeSingle()

    if (error || !transaction) {
      console.warn('[MOMO API] Transaction record not found in legacy table, returning processing state')
      return NextResponse.json({
        success: true,
        data: {
          transactionId,
          status: 'processing',
          amount: 0,
          phoneNumber: '',
          provider: '',
          message: 'Payment request is being processed. Please confirm on your phone and refresh shortly.',
        },
      })
    }

    const status = transaction.status || 'processing'

    if (status === 'successful') {
      await syncSuccessfulPayment(transaction)
    }

    return NextResponse.json({
      success: true,
      data: {
        transactionId: transaction.transaction_ref || transactionId,
        status,
        amount: transaction.amount,
        phoneNumber: transaction.payer_phone,
        provider: transaction.momo_response?.provider || 'mtn',
        completedAt: transaction.completed_at,
        message: getStatusMessage(status),
      },
    })
  } catch (error: any) {
    console.error('[MOMO API] Status check error:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to check payment status' },
      { status: 500 }
    )
  }
}

async function syncSuccessfulPayment(transaction: any) {
  try {
    const supabase = getSupabaseAdminClient()
    const invoiceId = transaction.invoice_id || transaction.external_id || transaction.momo_response?.invoice_id
    const referenceNumber = transaction.transaction_ref || transaction.transaction_id

    if (!invoiceId || !referenceNumber) {
      console.warn('[MOMO API] Successful transaction is missing invoice linkage:', {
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

      const { error: paymentError } = await supabase
        .from('payments')
        .insert({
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
        console.error('[MOMO API] Error creating payment record:', paymentError)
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
    console.error('[MOMO API] Error syncing successful payment:', error)
  }
}

function getStatusMessage(status: string): string {
  const messages: Record<string, string> = {
    pending: 'Payment request sent. Please check your phone to approve.',
    processing: 'Processing payment. Please wait...',
    successful: 'Payment completed successfully!',
    failed: 'Payment failed. Please try again.',
    cancelled: 'Payment was cancelled.',
    timeout: 'Payment request timed out. Please try again.',
  }
  return messages[status] || 'Unknown status'
}
