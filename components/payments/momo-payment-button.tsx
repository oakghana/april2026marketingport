'use client'

import { useEffect, useMemo, useState } from 'react'
import { buildKowriMarketplaceLink, openKowriCheckout } from '@/lib/kowri-marketplace'

interface MomoPaymentButtonProps {
  invoiceId: string
  invoiceNumber: string
  amount: number
  clientName?: string
  clientEmail?: string
  defaultPhoneNumber?: string
  fallbackUssdCode?: string
  fallbackMarketplaceLink?: string
  serviceReference?: string
}

type PaymentState = 'idle' | 'sending' | 'processing' | 'success' | 'error'

export default function MomoPaymentButton({
  invoiceId,
  invoiceNumber,
  amount,
  clientName,
  clientEmail,
  defaultPhoneNumber,
  fallbackUssdCode = '*227*6119#',
  fallbackMarketplaceLink = 'https://collections.kowri.app/6119',
  serviceReference,
}: MomoPaymentButtonProps) {
  const [phoneNumber, setPhoneNumber] = useState(defaultPhoneNumber || '')
  const [provider, setProvider] = useState<'MTN' | 'VODAFONE' | 'AIRTELTIGO'>('MTN')
  const [paymentState, setPaymentState] = useState<PaymentState>('idle')
  const [message, setMessage] = useState('Enter a mobile money number to request payment.')
  const [transactionId, setTransactionId] = useState('')

  const formattedAmount = Number(amount || 0).toFixed(2)
  const resolvedClientName = clientName || 'Client'
  const resolvedReference = serviceReference || invoiceNumber

  const marketplaceLink = useMemo(() => {
    return buildKowriMarketplaceLink({
      clientName: resolvedClientName,
      reference: resolvedReference,
      amount: formattedAmount,
      marketplaceLink: fallbackMarketplaceLink,
    })
  }, [resolvedClientName, resolvedReference, formattedAmount, fallbackMarketplaceLink])

  useEffect(() => {
    const cleaned = phoneNumber.replace(/\s+/g, '')
    if (/^0(24|25|54|55|59)/.test(cleaned)) setProvider('MTN')
    else if (/^0(20|50)/.test(cleaned)) setProvider('VODAFONE')
    else if (/^0(26|27|56|57)/.test(cleaned)) setProvider('AIRTELTIGO')
  }, [phoneNumber])

  async function handlePayment() {
    try {
      setPaymentState('sending')
      setMessage('Sending payment request...')

      const response = await fetch('/api/payments/momo/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId,
          phoneNumber,
          provider,
          customerName: clientName,
          customerEmail: clientEmail,
        }),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        setPaymentState('error')
        setMessage(data.error || 'Unable to start payment request.')
        return
      }

      setTransactionId(data.data.transactionId || '')
      setPaymentState('processing')
      setMessage(data.data.message || 'Payment request sent. Please approve it on your phone.')
    } catch (error: any) {
      setPaymentState('error')
      setMessage(error?.message || 'Unexpected payment error.')
    }
  }

  async function handleCheckStatus() {
    if (!transactionId) return

    try {
      const response = await fetch(`/api/payments/momo/status?transactionId=${transactionId}`)
      const data = await response.json()

      if (data.success && data.data?.status === 'successful') {
        setPaymentState('success')
        setMessage('Payment completed successfully.')
        return
      }

      if (data.success && ['failed', 'cancelled'].includes(data.data?.status)) {
        setPaymentState('error')
        setMessage(data.data?.message || 'Payment failed or was cancelled.')
        return
      }

      setPaymentState('processing')
      setMessage(data.data?.message || 'Payment is still processing. Please check your phone.')
    } catch (error: any) {
      setPaymentState('error')
      setMessage(error?.message || 'Could not check payment status.')
    }
  }

  async function handleOpenMarketplace() {
    await openKowriCheckout({
      clientName: resolvedClientName,
      reference: resolvedReference,
      amount: formattedAmount,
      marketplaceLink: fallbackMarketplaceLink,
    })
  }

  return (
    <div className="w-full max-w-md rounded-lg border bg-white p-4 shadow-sm space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Pay with Mobile Money</h2>
        <p className="text-sm text-gray-600">Invoice {invoiceNumber} • GHS {formattedAmount}</p>
      </div>

      <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 space-y-1">
        <div><strong>Client:</strong> {resolvedClientName}</div>
        <div><strong>Reference:</strong> {resolvedReference}</div>
        <div><strong>Amount:</strong> GHS {formattedAmount}</div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Phone Number</label>
        <input
          className="w-full rounded-md border px-3 py-2 outline-none"
          type="tel"
          placeholder="0XXXXXXXXX"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Provider</label>
        <select
          className="w-full rounded-md border px-3 py-2 outline-none"
          value={provider}
          onChange={(e) => setProvider(e.target.value as 'MTN' | 'VODAFONE' | 'AIRTELTIGO')}
        >
          <option value="MTN">MTN Mobile Money</option>
          <option value="VODAFONE">Vodafone Cash</option>
          <option value="AIRTELTIGO">AirtelTigo Money</option>
        </select>
      </div>

      <div className="rounded-md border p-3 text-sm bg-slate-50">
        {message}
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={handlePayment}
          disabled={paymentState === 'sending' || phoneNumber.replace(/\D/g, '').length < 10}
          className="rounded-md bg-green-600 px-4 py-2 text-white disabled:opacity-50"
        >
          {paymentState === 'sending' ? 'Sending Request...' : 'Send Payment Prompt'}
        </button>

        {transactionId && (
          <button
            type="button"
            onClick={handleCheckStatus}
            className="rounded-md border px-4 py-2"
          >
            Check Payment Status
          </button>
        )}

        <button
          type="button"
          onClick={handleOpenMarketplace}
          className="rounded-md border border-emerald-600 px-4 py-2 text-emerald-700"
        >
          Open Kowri Marketplace for Testing
        </button>
      </div>

      <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900 space-y-1 break-all">
        <div><strong>Marketplace Link:</strong></div>
        <a href={marketplaceLink} target="_blank" rel="noreferrer" className="underline">
          {marketplaceLink}
        </a>
        <div><strong>USSD:</strong> {fallbackUssdCode}</div>
      </div>
    </div>
  )
}
