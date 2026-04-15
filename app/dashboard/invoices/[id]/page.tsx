"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { 
  ArrowLeft, 
  Download, 
  Mail, 
  Edit, 
  CreditCard,
  Building2,
  Calendar,
  FileText,
  MapPin,
  User,
  Phone,
  AtSign
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface InvoiceLineItem {
  id: string
  chemical_name: string
  quantity: number
  unit_rate: number
  total: number
}

interface Invoice {
  id: string
  invoice_number: string
  invoice_date: string
  due_date: string
  status: string
  subtotal: number
  discount_percentage: number
  discount_amount: number
  commission_percentage: number
  commission_amount: number
  total_amount: number
  notes: string | null
  prepared_by_name?: string
  client: {
    name: string
    email: string
    phone: string
    address: string
  }
  estimate: {
    estimate_number: string
    jcr_number: string
  }
  extra?: {
    location_id?: string
    location_name?: string
    location_region?: string
    prepared_by?: string
    prepared_by_name?: string
    jcr_number?: string
    [key: string]: any
  }
  line_items?: any[]
}

export default function InvoiceViewPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const { toast } = useToast()
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [resolvedParams, setResolvedParams] = useState<{ id: string } | null>(null)

  useEffect(() => {
    params.then(setResolvedParams)
  }, [params])

  useEffect(() => {
    if (resolvedParams) {
      fetchInvoice()
    }
  }, [resolvedParams])

  const fetchInvoice = async () => {
    if (!resolvedParams) return

    try {
      setLoading(true)
      const response = await fetch(`/api/invoices/${resolvedParams.id}`)
      
      if (!response.ok) {
        throw new Error("Failed to fetch invoice")
      }

      const data = await response.json()
      setInvoice(data.invoice)
    } catch (error) {
      console.error("Error fetching invoice:", error)
      toast({
        title: "Error",
        description: "Failed to load invoice details",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleGeneratePDF = async () => {
    if (!invoice) return

    try {
      setActionLoading("pdf")
      const response = await fetch(`/api/invoices/${invoice.id}/pdf`, {
        method: "POST",
      })

      if (!response.ok) {
        throw new Error("Failed to generate PDF")
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${invoice.invoice_number}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)

      toast({
        title: "Success",
        description: "PDF generated successfully",
      })
    } catch (error) {
      console.error("Error generating PDF:", error)
      toast({
        title: "Error",
        description: "Failed to generate PDF",
        variant: "destructive",
      })
    } finally {
      setActionLoading(null)
    }
  }

  const handleEmailInvoice = async () => {
    if (!invoice) return

    try {
      setActionLoading("email")
      const response = await fetch(`/api/invoices/${invoice.id}/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: invoice.client.email }),
      })

      if (!response.ok) {
        throw new Error("Failed to send email")
      }

      toast({
        title: "Success",
        description: `Invoice emailed to ${invoice.client.email}`,
      })

      // Refresh invoice to get updated status
      fetchInvoice()
    } catch (error) {
      console.error("Error sending email:", error)
      toast({
        title: "Error",
        description: "Failed to send email",
        variant: "destructive",
      })
    } finally {
      setActionLoading(null)
    }
  }

  const handleOpenKowriMarketplace = () => {
    if (!invoice) return

    toast({
      title: "Kowri Marketplace Testing Enabled",
      description: `Open the payment page for ${invoice.invoice_number} and use the Kowri test button with Tampermonkey enabled.`,
    })

    router.push(`/pay/${invoice.id}`)
  }

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
      draft: { label: "Draft", variant: "secondary" },
      sent: { label: "Sent", variant: "default" },
      paid: { label: "Paid", variant: "outline" },
      partially_paid: { label: "Partially Paid", variant: "outline" },
      overdue: { label: "Overdue", variant: "destructive" },
    }

    const config = statusConfig[status] || statusConfig.draft
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-GH", {
      style: "currency",
      currency: "GHS",
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  }

  // Calculate tax breakdown
  const calculateTaxes = () => {
    if (!invoice) return null

    // Calculate subtotal from line_items if not provided by API
    let subtotal = invoice.subtotal || 0
    
    if ((!subtotal || subtotal === 0) && invoice.line_items && Array.isArray(invoice.line_items) && invoice.line_items.length > 0) {
      subtotal = invoice.line_items.reduce((sum: number, item: any) => {
        const quantity = parseFloat(item.quantity) || 0
        const rate = parseFloat(item.rate) || 0
        return sum + (quantity * rate)
      }, 0)
    }

    const discountAmount = invoice.discount_amount || 0
    const afterDiscount = subtotal - discountAmount
    const taxExclusive = afterDiscount
    const nhil = Number((taxExclusive * 0.025).toFixed(2)) // 2.5%
    const getfund = Number((taxExclusive * 0.025).toFixed(2)) // 2.5%
    const vat = Number((taxExclusive * 0.15).toFixed(2)) // 15%
    const totalTax = Number((nhil + getfund + vat).toFixed(2)) // Flat 20%
    const totalInclusive = Number((taxExclusive + totalTax).toFixed(2))

    return {
      subtotal,
      afterDiscount,
      taxExclusive,
      nhil,
      getfund,
      totalTax,
      vat,
      totalInclusive,
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading invoice...</div>
        </div>
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardContent className="p-12 text-center">
            <h2 className="text-2xl font-semibold text-gray-700 mb-4">Invoice Not Found</h2>
            <p className="text-gray-600 mb-6">The invoice you're looking for doesn't exist.</p>
            <Button onClick={() => router.back()}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Invoices
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const taxes = calculateTaxes()

  return (
    <div className="container mx-auto py-8 px-4 max-w-5xl">
      {/* Header Actions */}
      <div className="flex items-center justify-between mb-6">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Invoices
        </Button>
        <div className="flex items-center gap-2">
          {invoice.status === "draft" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/dashboard/invoices/${invoice.id}/edit`)}
            >
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(`/dashboard/payments/new?invoiceId=${invoice.id}`)}
          >
            <CreditCard className="mr-2 h-4 w-4" />
            Make Payment
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleOpenKowriMarketplace}
          >
            <CreditCard className="mr-2 h-4 w-4" />
            Kowri Marketplace Test
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleGeneratePDF}
            disabled={actionLoading === "pdf"}
          >
            <Download className="mr-2 h-4 w-4" />
            {actionLoading === "pdf" ? "Generating..." : "Download PDF"}
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={handleEmailInvoice}
            disabled={actionLoading === "email"}
          >
            <Mail className="mr-2 h-4 w-4" />
            {actionLoading === "email" ? "Sending..." : "Email to Client"}
          </Button>
        </div>
      </div>

      {/* Company Header Card */}
      <Card className="mb-6 border-2">
        <CardContent className="pt-6">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold">QUALITY CONTROL COMPANY LIMITED</h1>
            <h2 className="text-xl font-semibold">(COCOBOD)</h2>
            <div className="text-sm text-muted-foreground">
              <p>P.O BOX M54, ACCRA</p>
              <p>www.qccgh.com | info@qccgh.com | GA-105-8378 | +233-571-461-114</p>
            </div>
          </div>
          <Separator className="my-4" />
          <div className="text-center">
            <h3 className="text-3xl font-bold border-b-2 border-black inline-block pb-1">
              INVOICE
            </h3>
          </div>
        </CardContent>
      </Card>

      {/* Invoice Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Invoice Information */}
        <Card>
          <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
            <CardTitle className="text-lg flex items-center">
              <FileText className="mr-2 h-5 w-5" />
              Invoice Details
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Invoice Number:</span>
              <span className="font-semibold">{invoice.invoice_number}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">JCR Number:</span>
              <span className="font-medium">{invoice.estimate.jcr_number}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Estimate Number:</span>
              <span className="font-medium">{invoice.estimate.estimate_number}</span>
            </div>
            <Separator />
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground flex items-center">
                <Calendar className="mr-1 h-4 w-4" />
                Invoice Date:
              </span>
              <span className="font-medium">{formatDate(invoice.invoice_date)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground flex items-center">
                <Calendar className="mr-1 h-4 w-4" />
                Due Date:
              </span>
              <span className="font-medium">{formatDate(invoice.due_date)}</span>
            </div>
            <Separator />
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Status:</span>
              {getStatusBadge(invoice.status)}
            </div>
            {invoice.extra?.source && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Source:</span>
                <Badge variant={invoice.extra.source === "jcr_estimate" ? "default" : "secondary"}>
                  {invoice.extra.source === "jcr_estimate" ? "JCR Estimate" : "Manual"}
                </Badge>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground flex items-center">
                <User className="mr-1 h-4 w-4" />
                Prepared By:
              </span>
              <span className="font-medium">{invoice.prepared_by_name || 'N/A'}</span>
            </div>
          </CardContent>
        </Card>

        {/* Client Information */}
        <Card>
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50">
            <CardTitle className="text-lg flex items-center">
              <Building2 className="mr-2 h-5 w-5" />
              Client Information
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-3">
            <div>
              <span className="text-sm text-muted-foreground">Client Name:</span>
              <p className="font-semibold text-lg">{invoice.client?.name || 'N/A'}</p>
            </div>
            <Separator />
            <div className="flex items-start gap-2">
              <AtSign className="h-4 w-4 mt-1 text-muted-foreground" />
              <div className="flex-1">
                <span className="text-sm text-muted-foreground">Email:</span>
                <p className="font-medium">{invoice.client?.email || 'N/A'}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Phone className="h-4 w-4 mt-1 text-muted-foreground" />
              <div className="flex-1">
                <span className="text-sm text-muted-foreground">Phone:</span>
                <p className="font-medium">{invoice.client?.phone || 'N/A'}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 mt-1 text-muted-foreground" />
              <div className="flex-1">
                <span className="text-sm text-muted-foreground">Address:</span>
                <p className="font-medium">{invoice.client?.address || 'N/A'}</p>
              </div>
            </div>
            <Separator />
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 mt-1 text-muted-foreground" />
              <div className="flex-1">
                <span className="text-sm text-muted-foreground">Location:</span>
                <p className="font-medium">{invoice.extra?.location_name || 'N/A'}</p>
                <p className="text-sm text-muted-foreground">{invoice.extra?.location_region || ''}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Line Items Table */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Invoice Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-muted">
                <tr>
                  <th className="text-left p-3 font-semibold border-b">#</th>
                  <th className="text-left p-3 font-semibold border-b">Chemical Name</th>
                  <th className="text-right p-3 font-semibold border-b">Quantity</th>
                  <th className="text-right p-3 font-semibold border-b">Unit Rate</th>
                  <th className="text-right p-3 font-semibold border-b">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoice.line_items && invoice.line_items.length > 0 ? (
                  invoice.line_items.map((item: any, index: number) => {
                    const quantity = parseFloat(item.quantity) || 0
                    const rate = parseFloat(item.rate) || 0
                    const total = quantity * rate
                    
                    return (
                      <tr key={index} className="border-b last:border-b-0">
                        <td className="p-3">{index + 1}</td>
                        <td className="p-3 font-medium">{item.chemical || item.chemical_name || 'N/A'}</td>
                        <td className="p-3 text-right">{quantity.toFixed(2)}</td>
                        <td className="p-3 text-right">{formatCurrency(rate)}</td>
                        <td className="p-3 text-right font-semibold">{formatCurrency(total)}</td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-muted-foreground">
                      No line items found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Calculations Card */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Invoice Calculations</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {/* Subtotal and Discounts */}
            <div className="flex justify-between items-center pb-3 border-b">
              <span className="font-medium">Subtotal:</span>
              <span className="font-semibold text-lg">{formatCurrency(taxes?.subtotal || 0)}</span>
            </div>

            {invoice.discount_percentage > 0 && (
              <div className="flex justify-between items-center text-red-600">
                <span>Discount ({invoice.discount_percentage}%):</span>
                <span>- {formatCurrency(invoice.discount_amount)}</span>
              </div>
            )}

            {invoice.commission_percentage > 0 && (
              <div className="flex justify-between items-center text-orange-600">
                <span>Commission ({invoice.commission_percentage}%):</span>
                <span>- {formatCurrency(invoice.commission_amount)}</span>
              </div>
            )}

            {taxes && (
              <>
                <div className="flex justify-between items-center pt-3 border-t">
                  <span>After Discount:</span>
                  <span className="font-medium">{formatCurrency(taxes.afterDiscount)}</span>
                </div>

                <Separator className="my-4" />
                <div className="space-y-2 bg-muted p-4 rounded-lg">
                  <h4 className="font-semibold mb-3">Tax Breakdown</h4>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Tax Exclusive Total (A):</span>
                    <span className="font-medium">{formatCurrency(taxes.taxExclusive)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm">NHIL 2.5% (B):</span>
                    <span className="font-medium">{formatCurrency(taxes.nhil)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm">GETFUND 2.5% (C):</span>
                    <span className="font-medium">{formatCurrency(taxes.getfund)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm">VAT 15%:</span>
                    <span className="font-medium">{formatCurrency(taxes.vat)}</span>
                  </div>
                  
                  <Separator className="my-2" />
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold">Total Tax (20%):</span>
                    <span className="font-semibold">{formatCurrency(taxes.totalTax)}</span>
                  </div>
                </div>

                <Separator className="my-4" />

                <div className="flex justify-between items-center pt-3 bg-primary/10 p-4 rounded-lg">
                  <span className="text-lg font-bold">Total Tax Inclusive:</span>
                  <span className="text-2xl font-bold text-primary">
                    {formatCurrency(taxes.totalInclusive)}
                  </span>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Notes */}
      {invoice.notes && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground whitespace-pre-wrap">{invoice.notes}</p>
          </CardContent>
        </Card>
      )}

      {/* Footer */}
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-sm text-muted-foreground italic">
            Please, in all payments, quote the Invoice Number above as your reference.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
