"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"
import { Plus, Trash2, AlertCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface InvoiceItem {
  id: string
  description: string
  quantity: number
  rate: number
  amount: number
}

export default function NewInvoicePage() {
  const { toast } = useToast()
  const router = useRouter()
  const [discount, setDiscount] = useState(5)
  const [commission, setCommission] = useState(5)
  const [requiresApproval, setRequiresApproval] = useState(false)
  const [items, setItems] = useState<InvoiceItem[]>([{ id: "1", description: "", quantity: 1, rate: 0, amount: 0 }])

  const addItem = () => {
    setItems([
      ...items,
      {
        id: Date.now().toString(),
        description: "",
        quantity: 1,
        rate: 0,
        amount: 0,
      },
    ])
  }

  const removeItem = (id: string) => {
    setItems(items.filter((item) => item.id !== id))
  }

  const updateItem = (id: string, field: keyof InvoiceItem, value: any) => {
    setItems(
      items.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value }
          if (field === "quantity" || field === "rate") {
            updated.amount = updated.quantity * updated.rate
          }
          return updated
        }
        return item
      }),
    )
  }

  const handleDiscountChange = (value: number) => {
    setDiscount(value)
    setRequiresApproval(value > 5)
  }

  const handleCommissionChange = (value: number) => {
    setCommission(value)
    setRequiresApproval(value > 5)
  }

  const subtotal = items.reduce((sum, item) => sum + item.amount, 0)
  const discountAmount = Number((subtotal * (discount / 100)).toFixed(2))
  const afterDiscount = Number((subtotal - discountAmount).toFixed(2))
  const commissionAmount = Number((afterDiscount * (commission / 100)).toFixed(2))
  const taxExclusiveTotal = Number((afterDiscount + commissionAmount).toFixed(2))
  const nhil = Number((taxExclusiveTotal * 0.025).toFixed(2))
  const getfund = Number((taxExclusiveTotal * 0.025).toFixed(2))
  const vat = Number((taxExclusiveTotal * 0.15).toFixed(2))
  const totalTax = Number((nhil + getfund + vat).toFixed(2))
  const total = Number((taxExclusiveTotal + totalTax).toFixed(2))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (requiresApproval) {
      toast({
        title: "Approval Required",
        description: "This invoice requires directorate approval due to discount/commission above 5%.",
      })
    } else {
      toast({
        title: "Invoice Created",
        description: "The invoice has been created successfully.",
      })
    }

    router.push("/dashboard/invoices")
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Create New Invoice</h1>
        <p className="text-muted-foreground">Generate an invoice for approved services</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="space-y-6">
          {requiresApproval && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                This invoice requires directorate approval because the discount or commission exceeds the default 5%.
              </AlertDescription>
            </Alert>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Client Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="clientName">Client Name *</Label>
                  <Input id="clientName" required />
                </div>
                <div>
                  <Label htmlFor="clientEmail">Client Email *</Label>
                  <Input id="clientEmail" type="email" required />
                </div>
                <div>
                  <Label htmlFor="clientPhone">Client Phone</Label>
                  <Input id="clientPhone" type="tel" />
                </div>
                <div>
                  <Label htmlFor="invoiceDate">Invoice Date *</Label>
                  <Input id="invoiceDate" type="date" required />
                </div>
                <div>
                  <Label htmlFor="dueDate">Due Date *</Label>
                  <Input id="dueDate" type="date" required />
                </div>
                <div>
                  <Label htmlFor="requestRef">Request Reference</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select approved request" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PT015-894-185">PT015-894-185</SelectItem>
                      <SelectItem value="ET562-483-774">ET562-483-774</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="clientAddress">Client Address</Label>
                <Textarea id="clientAddress" rows={3} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Invoice Items</CardTitle>
                <Button type="button" variant="outline" size="sm" onClick={addItem}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Item
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {items.map((item, index) => (
                  <div key={item.id} className="flex gap-4 items-end">
                    <div className="flex-1">
                      <Label>Description</Label>
                      <Input
                        value={item.description}
                        onChange={(e) => updateItem(item.id, "description", e.target.value)}
                        placeholder="Service description"
                      />
                    </div>
                    <div className="w-24">
                      <Label>Quantity</Label>
                      <Input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => updateItem(item.id, "quantity", Number.parseFloat(e.target.value))}
                      />
                    </div>
                    <div className="w-32">
                      <Label>Rate (GH₵)</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.rate}
                        onChange={(e) => updateItem(item.id, "rate", Number.parseFloat(e.target.value))}
                      />
                    </div>
                    <div className="w-32">
                      <Label>Amount (GH₵)</Label>
                      <Input type="number" value={item.amount.toFixed(2)} disabled />
                    </div>
                    {items.length > 1 && (
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(item.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pricing & Taxes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="discount">Discount (%) *</Label>
                  <Input
                    id="discount"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={discount}
                    onChange={(e) => handleDiscountChange(Number.parseFloat(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Default: 5%. Values above 5% require directorate approval.
                  </p>
                </div>
                <div>
                  <Label htmlFor="commission">Commission (%) *</Label>
                  <Input
                    id="commission"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={commission}
                    onChange={(e) => handleCommissionChange(Number.parseFloat(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Default: 5%. Values above 5% require directorate approval.
                  </p>
                </div>
              </div>

              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="font-medium">GH₵ {subtotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Discount ({discount}%):</span>
                  <span className="font-medium text-red-600">- GH₵ {discountAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">After Discount:</span>
                  <span className="font-medium">GH₵ {afterDiscount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Commission ({commission}%):</span>
                  <span className="font-medium text-amber-600">GH₵ {commissionAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tax Exclusive Total:</span>
                  <span className="font-medium">GH₵ {taxExclusiveTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">NHIL (2.5%):</span>
                  <span className="font-medium">GH₵ {nhil.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">GETFund (2.5%):</span>
                  <span className="font-medium">GH₵ {getfund.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">VAT (15%):</span>
                  <span className="font-medium">GH₵ {vat.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Tax (20%):</span>
                  <span className="font-medium">GH₵ {totalTax.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-lg font-bold border-t pt-2">
                  <span>Total Amount:</span>
                  <span className="text-primary">GH₵ {total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Additional Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" rows={4} placeholder="Add any additional notes or terms..." />
              </div>
              <div>
                <Label htmlFor="paymentTerms">Payment Terms</Label>
                <Textarea id="paymentTerms" rows={3} placeholder="Specify payment terms and conditions..." />
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-4 justify-end">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" variant="outline">
              Save as Draft
            </Button>
            <Button type="submit">{requiresApproval ? "Submit for Approval" : "Create Invoice"}</Button>
          </div>
        </div>
      </form>
    </div>
  )
}
