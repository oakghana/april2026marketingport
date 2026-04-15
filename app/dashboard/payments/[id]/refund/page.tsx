"use client"

import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { mockPayments } from "@/lib/mock-data"
import { ArrowLeft, AlertTriangle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function ProcessRefundPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const paymentId = params.id as string

  const payment = mockPayments.find((p) => p.id === paymentId)

  const [refundData, setRefundData] = useState({
    refundAmount: payment?.amount.toString() || "",
    refundMethod: "",
    reason: "",
    refundDate: new Date().toISOString().split("T")[0],
  })

  if (!payment) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-12 text-center">
            <h2 className="text-2xl font-semibold text-gray-700 mb-4">Payment Not Found</h2>
            <Button onClick={() => router.push("/dashboard/payments")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Payments
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const handleProcessRefund = () => {
    toast({
      title: "Refund Processed",
      description: `Refund of GHS ${refundData.refundAmount} has been initiated for ${payment.clientName}.`,
    })
    router.push("/dashboard/payments")
  }

  return (
    <div className="p-6 space-y-6">
      <Button variant="outline" onClick={() => router.push(`/dashboard/payments/${paymentId}`)}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Payment Details
      </Button>

      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Process Refund</CardTitle>
          <p className="text-sm text-gray-600">Payment Reference: {payment.reference}</p>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Processing a refund will reverse the payment and update the invoice status. This action cannot be undone.
            </AlertDescription>
          </Alert>

          {/* Original Payment Info */}
          <div className="bg-gray-50 p-4 rounded-lg space-y-2">
            <h3 className="font-semibold text-gray-700 mb-3">Original Payment Information</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Client:</span>
                <p className="font-medium">{payment.clientName}</p>
              </div>
              <div>
                <span className="text-gray-600">Invoice Number:</span>
                <p className="font-medium">{payment.invoiceNumber}</p>
              </div>
              <div>
                <span className="text-gray-600">Original Amount:</span>
                <p className="font-medium">GHS {payment.amount.toLocaleString()}</p>
              </div>
              <div>
                <span className="text-gray-600">Payment Date:</span>
                <p className="font-medium">{payment.date}</p>
              </div>
              <div>
                <span className="text-gray-600">Payment Method:</span>
                <p className="font-medium">{payment.method}</p>
              </div>
            </div>
          </div>

          {/* Refund Details */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="refundAmount">Refund Amount (GHS)</Label>
              <Input
                id="refundAmount"
                type="number"
                step="0.01"
                value={refundData.refundAmount}
                onChange={(e) => setRefundData({ ...refundData, refundAmount: e.target.value })}
                max={payment.amount}
              />
              <p className="text-xs text-gray-500 mt-1">Maximum refundable: GHS {payment.amount.toLocaleString()}</p>
            </div>

            <div>
              <Label htmlFor="refundMethod">Refund Method</Label>
              <Select
                value={refundData.refundMethod}
                onValueChange={(value) => setRefundData({ ...refundData, refundMethod: value })}
              >
                <SelectTrigger id="refundMethod">
                  <SelectValue placeholder="Select refund method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="mobile_money">Mobile Money</SelectItem>
                  <SelectItem value="original_method">Original Payment Method</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="refundDate">Refund Date</Label>
              <Input
                id="refundDate"
                type="date"
                value={refundData.refundDate}
                onChange={(e) => setRefundData({ ...refundData, refundDate: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="reason">Reason for Refund</Label>
              <Textarea
                id="reason"
                value={refundData.reason}
                onChange={(e) => setRefundData({ ...refundData, reason: e.target.value })}
                placeholder="Enter the reason for processing this refund..."
                rows={4}
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => router.push(`/dashboard/payments/${paymentId}`)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button onClick={handleProcessRefund} className="flex-1 bg-red-600 hover:bg-red-700">
              Process Refund
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
