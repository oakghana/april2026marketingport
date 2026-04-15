"use client"

import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { mockInvoices } from "@/lib/mock-data"
import { ArrowLeft, Save, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export default function EditInvoicePage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const invoiceId = params.id as string

  const invoice = mockInvoices.find((inv) => inv.id === invoiceId)

  const [formData, setFormData] = useState({
    invoiceDate: invoice?.date || "",
    termsOfPayment: invoice?.termsOfPayment || "",
    customerNumber: invoice?.customerNumber || "",
    comments: invoice?.comments || "",
    lineItems: invoice?.lineItems || [],
  })

  if (!invoice) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-12 text-center">
            <h2 className="text-2xl font-semibold text-gray-700 mb-4">Invoice Not Found</h2>
            <p className="text-gray-600 mb-6">The invoice you're looking for doesn't exist.</p>
            <Button onClick={() => router.push("/dashboard/invoices/all")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Invoices
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const handleSave = () => {
    toast({
      title: "Invoice Updated",
      description: `Invoice ${invoice.invoiceNumber} has been updated successfully.`,
    })
    router.push(`/dashboard/invoices/${invoiceId}`)
  }

  const handleLineItemChange = (index: number, field: string, value: string) => {
    const updatedItems = [...formData.lineItems]
    updatedItems[index] = {
      ...updatedItems[index],
      [field]: field === "quantity" || field === "unitPrice" ? Number.parseFloat(value) || 0 : value,
    }
    if (field === "quantity" || field === "unitPrice") {
      updatedItems[index].total = updatedItems[index].quantity * updatedItems[index].unitPrice
    }
    setFormData({ ...formData, lineItems: updatedItems })
  }

  const handleRemoveLineItem = (index: number) => {
    const updatedItems = formData.lineItems.filter((_, i) => i !== index)
    setFormData({ ...formData, lineItems: updatedItems })
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Button variant="outline" onClick={() => router.push(`/dashboard/invoices/${invoiceId}`)}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Invoice
          </Button>
        </div>
        <Button onClick={handleSave}>
          <Save className="mr-2 h-4 w-4" />
          Save Changes
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Edit Invoice: {invoice.invoiceNumber}</CardTitle>
          <p className="text-sm text-gray-600">Client: {invoice.clientName}</p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Non-editable Marketing Data */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h3 className="font-semibold mb-3 text-gray-700">Marketing Data (Read-Only)</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <Label className="text-gray-600">Client Name</Label>
                <Input value={invoice.clientName} disabled className="bg-gray-100" />
              </div>
              <div>
                <Label className="text-gray-600">JCR Number</Label>
                <Input value={invoice.jcrNumber} disabled className="bg-gray-100" />
              </div>
              <div>
                <Label className="text-gray-600">Discount Applied</Label>
                <Input value={`${invoice.discount}%`} disabled className="bg-gray-100" />
              </div>
              <div>
                <Label className="text-gray-600">Commission Applied</Label>
                <Input value={`${invoice.commission}%`} disabled className="bg-gray-100" />
              </div>
            </div>
          </div>

          {/* Editable Invoice Details */}
          <div className="space-y-4">
            <h3 className="font-semibold text-gray-700">Invoice Details (Editable)</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="invoiceDate">Invoice Date</Label>
                <Input
                  id="invoiceDate"
                  type="date"
                  value={formData.invoiceDate}
                  onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="termsOfPayment">Terms Of Payment</Label>
                <Input
                  id="termsOfPayment"
                  value={formData.termsOfPayment}
                  onChange={(e) => setFormData({ ...formData, termsOfPayment: e.target.value })}
                  placeholder="e.g., Cheque, Cash, Bank Transfer"
                />
              </div>
              <div>
                <Label htmlFor="customerNumber">Customer Number</Label>
                <Input
                  id="customerNumber"
                  value={formData.customerNumber}
                  onChange={(e) => setFormData({ ...formData, customerNumber: e.target.value })}
                  placeholder="Enter customer number"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="comments">Comments</Label>
              <Textarea
                id="comments"
                value={formData.comments}
                onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
                placeholder="Enter any comments or notes"
                rows={3}
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-4">
            <h3 className="font-semibold text-gray-700">Line Items</h3>
            <div className="space-y-3">
              {formData.lineItems.map((item, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 items-end p-3 bg-gray-50 rounded-lg">
                  <div className="col-span-4">
                    <Label className="text-xs">Description</Label>
                    <Input
                      value={item.description}
                      onChange={(e) => handleLineItemChange(index, "description", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">Quantity</Label>
                    <Input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => handleLineItemChange(index, "quantity", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">Unit Price</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(e) => handleLineItemChange(index, "unitPrice", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">Total</Label>
                    <Input value={item.total.toFixed(2)} disabled className="text-sm bg-gray-100" />
                  </div>
                  <div className="col-span-2">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleRemoveLineItem(index)}
                      className="w-full"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
