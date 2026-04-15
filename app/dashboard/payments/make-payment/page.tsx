"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { 
  ArrowLeft, 
  DollarSign, 
  FileText, 
  Calendar, 
  CreditCard,
  Search,
  CheckCircle,
  AlertCircle
} from "lucide-react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"

interface Invoice {
  id: number
  invoice_number: string
  total_amount: number
  status: string
  due_date: string
  client: {
    name: string
    email: string
  }
  estimate?: {
    estimate_number: string
    jcr_number?: string
  }
  totalPaid: number
  outstandingAmount: number
}

export default function MakePaymentPage() {
  const { user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()

  const [invoiceNumber, setInvoiceNumber] = useState("")
  const [searchingInvoice, setSearchingInvoice] = useState(false)
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [paymentAmount, setPaymentAmount] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("bank_transfer")
  const [paymentDate, setPaymentDate] = useState(() => {
    const today = new Date()
    return today.toISOString().split('T')[0]
  })
  const [transactionReference, setTransactionReference] = useState("")
  const [paymentNotes, setPaymentNotes] = useState("")
  const [processing, setProcessing] = useState(false)

  const paymentMethods = [
    { value: "bank_transfer", label: "Bank Transfer" },
    { value: "cheque", label: "Cheque" },
    { value: "cash", label: "Cash" },
    { value: "mobile_money", label: "Mobile Money" },
    { value: "credit_card", label: "Credit Card" },
    { value: "other", label: "Other" }
  ]

  const searchInvoice = async () => {
    if (!invoiceNumber.trim()) {
      toast({
        title: "Invoice number required",
        description: "Please enter an invoice number to search",
        variant: "destructive"
      })
      return
    }

    try {
      setSearchingInvoice(true)
      const response = await fetch(`/api/invoices/search?invoice_number=${encodeURIComponent(invoiceNumber)}`)
      const data = await response.json()

      if (data.success && data.invoice) {
        setInvoice(data.invoice)
        // Set payment amount to outstanding amount by default
        setPaymentAmount(data.invoice.outstandingAmount.toString())
      } else {
        toast({
          title: "Invoice not found",
          description: "No invoice found with this number",
          variant: "destructive"
        })
        setInvoice(null)
      }
    } catch (error) {
      console.error("Error searching invoice:", error)
      toast({
        title: "Search failed",
        description: "Failed to search for invoice",
        variant: "destructive"
      })
    } finally {
      setSearchingInvoice(false)
    }
  }

  const openKowriMarketplace = (invoiceData: Invoice) => {
    toast({
      title: "Kowri Marketplace Unavailable",
      description: `Use the recorded payment form for ${invoiceData.invoice_number} or the invoice payment page while Kowri merchant 6119 is being fixed.`,
      variant: "destructive",
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!invoice) {
      toast({
        title: "No invoice selected",
        description: "Please search and select an invoice first",
        variant: "destructive"
      })
      return
    }

    const amount = parseFloat(paymentAmount)
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Invalid amount",
        description: "Please enter a valid payment amount",
        variant: "destructive"
      })
      return
    }

    if (amount > invoice.outstandingAmount) {
      toast({
        title: "Amount too high",
        description: `Payment amount cannot exceed outstanding amount of GHS ${invoice.outstandingAmount.toLocaleString()}`,
        variant: "destructive"
      })
      return
    }

    try {
      setProcessing(true)

      const response = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoice_id: invoice.id,
          amount_paid: amount,
          payment_method: paymentMethod,
          payment_date: paymentDate,
          transaction_reference: transactionReference,
          notes: paymentNotes,
          status: "completed"
        })
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Payment recorded",
          description: `Payment of GHS ${amount.toLocaleString()} has been successfully recorded`,
        })

        // Reset form
        setInvoiceNumber("")
        setInvoice(null)
        setPaymentAmount("")
        setTransactionReference("")
        setPaymentNotes("")
        setPaymentDate(new Date().toISOString().split('T')[0])
        
        // Optionally redirect to payments page
        setTimeout(() => {
          router.push("/dashboard/payments")
        }, 1500)
      } else {
        toast({
          title: "Payment failed",
          description: result.error || "Failed to record payment",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error("Error recording payment:", error)
      toast({
        title: "Error",
        description: "An error occurred while recording the payment",
        variant: "destructive"
      })
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Record Payment</h1>
          <p className="text-muted-foreground">
            Record payments received from clients
          </p>
        </div>
        <Link href="/dashboard/payments">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Payments
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Invoice Search */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Find Invoice
            </CardTitle>
            <CardDescription>Search for invoice by number</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="invoice-number">Invoice Number</Label>
              <div className="flex gap-2">
                <Input
                  id="invoice-number"
                  placeholder="INV-2024-001"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      searchInvoice()
                    }
                  }}
                />
                <Button 
                  onClick={searchInvoice} 
                  disabled={searchingInvoice}
                  size="icon"
                >
                  <Search className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {invoice && (
              <div className="mt-6 space-y-4 p-4 bg-muted rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Invoice Found</span>
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Client:</span>
                    <p className="font-medium">{invoice.client.name}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Invoice Number:</span>
                    <p className="font-medium">{invoice.invoice_number}</p>
                  </div>
                  {invoice.estimate?.estimate_number && (
                    <div>
                      <span className="text-muted-foreground">Estimate:</span>
                      <p className="font-medium">{invoice.estimate.estimate_number}</p>
                    </div>
                  )}
                  {invoice.estimate?.jcr_number && (
                    <div>
                      <span className="text-muted-foreground">JCR:</span>
                      <p className="font-medium text-purple-600">{invoice.estimate.jcr_number}</p>
                    </div>
                  )}
                  <div className="pt-2 border-t">
                    <span className="text-muted-foreground">Total Amount:</span>
                    <p className="text-lg font-bold">GHS {invoice.total_amount.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Paid:</span>
                    <p className="font-medium text-green-600">GHS {invoice.totalPaid.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Outstanding:</span>
                    <p className="font-bold text-orange-600">GHS {invoice.outstandingAmount.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Status:</span>
                    <Badge variant={invoice.status === 'paid' ? 'default' : 'secondary'}>
                      {invoice.status}
                    </Badge>
                  </div>
                </div>

                <Button type="button" variant="outline" className="w-full" disabled>
                  <CreditCard className="h-4 w-4 mr-2" />
                  Kowri Marketplace Unavailable
                </Button>
              </div>
            )}

            {!invoice && invoiceNumber && !searchingInvoice && (
              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-yellow-600" />
                  <p className="text-sm text-yellow-900">
                    No invoice found. Check the invoice number and try again.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment Form */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Payment Details
            </CardTitle>
            <CardDescription>Enter payment information</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="payment-amount">
                    Payment Amount (GHS) <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="payment-amount"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    disabled={!invoice}
                    required
                  />
                  {invoice && (
                    <p className="text-xs text-muted-foreground">
                      Outstanding: GHS {invoice.outstandingAmount.toLocaleString()}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="payment-method">
                    Payment Method <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={paymentMethod}
                    onValueChange={setPaymentMethod}
                    disabled={!invoice}
                    required
                  >
                    <SelectTrigger id="payment-method">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentMethods.map((method) => (
                        <SelectItem key={method.value} value={method.value}>
                          {method.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="payment-date">
                    Payment Date <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="payment-date"
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    disabled={!invoice}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="transaction-ref">Transaction Reference</Label>
                  <Input
                    id="transaction-ref"
                    placeholder="TXN-123456"
                    value={transactionReference}
                    onChange={(e) => setTransactionReference(e.target.value)}
                    disabled={!invoice}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Payment Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Add any additional notes about this payment..."
                  rows={4}
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  disabled={!invoice}
                />
              </div>

              <div className="flex gap-3">
                <Button
                  type="submit"
                  disabled={!invoice || processing}
                  className="w-full"
                >
                  {processing ? (
                    <>Processing...</>
                  ) : (
                    <>
                      <CreditCard className="h-4 w-4 mr-2" />
                      Record Payment
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setInvoiceNumber("")
                    setInvoice(null)
                    setPaymentAmount("")
                    setTransactionReference("")
                    setPaymentNotes("")
                    setPaymentDate(new Date().toISOString().split('T')[0])
                  }}
                  disabled={!invoice || processing}
                >
                  Clear
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Instructions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>1. Enter the invoice number in the search box and click the search button</p>
            <p>2. Verify the invoice details displayed on the left</p>
            <p>3. Enter the payment amount received (defaults to outstanding amount)</p>
            <p>4. Select the payment method and enter the transaction date</p>
            <p>5. Optionally add a transaction reference and notes</p>
            <p>6. Click "Record Payment" to save the payment information</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
