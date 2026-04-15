import MomoPaymentButton from '@/components/payments/momo-payment-button'
import PaymentWidgetBoundary from '@/components/payments/payment-widget-boundary'
import { calculateInvoiceTotals } from '@/lib/payment-calculations'
import { getSupabaseAdminClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

interface InvoiceRow {
  id: string
  invoice_number: string
  total_amount: number
  due_date: string
  status: string
  subtotal?: number
  discount_percentage?: number
  discount_amount?: number
  commission_percentage?: number
  commission_amount?: number
  line_items?: any[]
  client?: {
    name?: string
    email?: string
    phone?: string
    address?: string | null
  }
}

export default async function PayInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = getSupabaseAdminClient()

  const { data: invoice, error } = await supabase
    .from('invoices')
    .select(`
      id,
      invoice_number,
      total_amount,
      due_date,
      status,
      subtotal,
      discount_percentage,
      discount_amount,
      commission_percentage,
      commission_amount,
      line_items,
      client:clients(name, email, phone, address)
    `)
    .eq('id', id)
    .single()

  if (error || !invoice) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-xl rounded-lg border bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold mb-2">Invoice Not Found</h1>
          <p className="text-sm text-gray-600">The payment link could not find that invoice.</p>
        </div>
      </div>
    )
  }

  const { data: payments } = await supabase
    .from('payments')
    .select('amount, amount_paid')
    .eq('invoice_id', id)

  const totalPaid = Number(
    ((payments || []).reduce((sum: number, payment: any) => sum + (Number(payment.amount_paid) || Number(payment.amount) || 0), 0) || 0).toFixed(2),
  )

  const calculations = calculateInvoiceTotals(invoice as InvoiceRow)
  const invoiceTotal = calculations.totalInclusive || Number(invoice.total_amount) || 0
  const remainingBalance = Math.max(0, Number((invoiceTotal - totalPaid).toFixed(2)))
  const serviceReference = String(invoice.invoice_number || 'Invoice Payment')
  const client = (invoice as any).client || {}

  const formatMoney = (value: number) =>
    new Intl.NumberFormat('en-GH', { style: 'currency', currency: 'GHS' }).format(Number(value) || 0)

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold">Invoice Payment</h1>
          <p className="text-sm text-gray-600">Public payment link for {invoice.invoice_number}</p>
        </div>

        <div className="rounded-lg border bg-white p-6 shadow-sm space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-wide text-gray-500">Client</p>
              <p className="font-medium">{client.name || 'Client'}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-gray-500">Invoice</p>
              <p className="font-medium">{invoice.invoice_number}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-gray-500">Due Date</p>
              <p className="font-medium">{invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-gray-500">Status</p>
              <p className="font-medium capitalize">{String(invoice.status || 'pending').replace('_', ' ')}</p>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 p-4 space-y-2">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatMoney(calculations.subtotal || invoice.total_amount)}</span></div>
            <div className="flex justify-between"><span>Tax Inclusive Total</span><span>{formatMoney(invoiceTotal)}</span></div>
            <div className="flex justify-between text-green-700"><span>Amount Paid</span><span>{formatMoney(totalPaid)}</span></div>
            <div className="flex justify-between text-lg font-bold"><span>Amount Due</span><span>{formatMoney(remainingBalance)}</span></div>
          </div>
        </div>

        <div className="flex justify-center">
          <PaymentWidgetBoundary>
            <MomoPaymentButton
              invoiceId={invoice.id}
              invoiceNumber={invoice.invoice_number}
              amount={remainingBalance}
              clientName={client.name || 'Client'}
              clientEmail={client.email || ''}
              defaultPhoneNumber={client.phone || ''}
              serviceReference={serviceReference}
            />
          </PaymentWidgetBoundary>
        </div>
      </div>
    </div>
  )
}
