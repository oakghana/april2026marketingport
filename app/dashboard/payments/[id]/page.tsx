"use client"

import type React from "react"

import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { mockPayments, mockInvoices, mockEstimates } from "@/lib/mock-data"
import { ArrowLeft, Download, FileText, RefreshCw } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { generatePaymentPDF } from "@/lib/payment-pdf"

export default function ViewPaymentPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const paymentId = params.id as string

  const payment = mockPayments.find((p) => p.id === paymentId)
  const invoice = payment ? mockInvoices.find((inv) => inv.id === payment.invoiceId) : null
  const estimate = payment ? mockEstimates.find((est) => est.id === payment.estimateId) : null

  if (!payment) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-12 text-center">
            <h2 className="text-2xl font-semibold text-gray-700 mb-4">Payment Not Found</h2>
            <p className="text-gray-600 mb-6">The payment you're looking for doesn't exist.</p>
            <Button onClick={() => router.push("/dashboard/payments")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Payments
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const handlePrintPayment = () => {
    if (invoice) {
      generatePaymentPDF(payment, invoice, estimate)
      toast({ title: "Generating PDF", description: "Your payment summary PDF is being generated" })
    }
  }

  const handleViewInvoice = () => {
    if (payment.invoiceId) {
      router.push(`/dashboard/invoices/${payment.invoiceId}`)
    }
  }

  const handleProcessRefund = () => {
    router.push(`/dashboard/payments/${paymentId}/refund`)
  }

  return (
    <div className="p-6 space-y-6">
      {/* Action Bar */}
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={() => router.push("/dashboard/payments")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Payments
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleViewInvoice}>
            <FileText className="mr-2 h-4 w-4" />
            View Invoice
          </Button>
          <Button variant="outline" onClick={handleProcessRefund}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Process Refund
          </Button>
          <Button onClick={handlePrintPayment}>
            <Download className="mr-2 h-4 w-4" />
            Download PDF
          </Button>
        </div>
      </div>

      {/* Payment Details */}
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Payment Details</CardTitle>
            <Badge variant={payment.status === "completed" ? "default" : "secondary"}>
              {payment.status.toUpperCase()}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Payment Information */}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <Label className="text-sm font-semibold text-gray-600">Payment Reference</Label>
              <p className="text-lg font-medium">{payment.reference}</p>
            </div>
            <div>
              <Label className="text-sm font-semibold text-gray-600">Payment Date</Label>
              <p className="text-lg font-medium">{payment.date}</p>
            </div>
            <div>
              <Label className="text-sm font-semibold text-gray-600">Invoice Number</Label>
              <p className="text-lg font-medium">{payment.invoiceNumber}</p>
            </div>
            <div>
              <Label className="text-sm font-semibold text-gray-600">JCR Number</Label>
              <p className="text-lg font-medium">{payment.jcrNumber}</p>
            </div>
            <div>
              <Label className="text-sm font-semibold text-gray-600">Client Name</Label>
              <p className="text-lg font-medium">{payment.clientName}</p>
            </div>
            <div>
              <Label className="text-sm font-semibold text-gray-600">Location</Label>
              <p className="text-lg font-medium">{payment.location}</p>
            </div>
            <div>
              <Label className="text-sm font-semibold text-gray-600">Payment Method</Label>
              <p className="text-lg font-medium">{payment.method}</p>
            </div>
            <div>
              <Label className="text-sm font-semibold text-gray-600">Amount Paid</Label>
              <p className="text-2xl font-bold text-green-600">GHS {payment.amount.toLocaleString()}</p>
            </div>
          </div>

          {/* Discount and Commission */}
          {(payment.discount || payment.commission) && (
            <div className="grid grid-cols-2 gap-6 pt-4 border-t">
              {payment.discount && (
                <div>
                  <Label className="text-sm font-semibold text-gray-600">Discount Applied</Label>
                  <p className="text-lg font-medium">{payment.discount}</p>
                </div>
              )}
              {payment.commission && (
                <div>
                  <Label className="text-sm font-semibold text-gray-600">Commission</Label>
                  <p className="text-lg font-medium">{payment.commission}</p>
                </div>
              )}
            </div>
          )}

          {/* Processed By */}
          <div className="pt-4 border-t">
            <Label className="text-sm font-semibold text-gray-600">Processed By</Label>
            <p className="text-lg font-medium">{payment.processedBy || "N/A"}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <label className={className}>{children}</label>
}
