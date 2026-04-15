"use client"

import { useState, useEffect, use } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useRouter } from "next/navigation"
import { ArrowLeft, Download, Printer, Mail, Loader2 } from "lucide-react"
import { format } from "date-fns"
import { useToast } from "@/hooks/use-toast"

interface ReceiptData {
  payment: {
    id: number
    payment_number: string
    amount: number
    payment_method: string
    payment_date: string
    reference_number?: string
    notes?: string
    status: string
  }
  invoice: {
    id: number
    invoice_number: string
    total_amount: number
    due_date: string
    status: string
    created_at: string
    discount_percentage?: number
    discount_amount?: number
    commission_percentage?: number
    commission_amount?: number
    line_items?: Array<{
      description?: string
      application_against?: string
      chemical_used?: string
      application_rate?: string | number
      rate_per_unit?: string | number
      quantity?: string | number
      unit_price?: string | number
      amount?: string | number
    }>
  }
  estimate: {
    id: number
    estimate_number: string
    jcr_number: string
    total_amount: number
  }
  client: {
    id: number
    name: string
    email: string
    phone: string
    address: string
  }
  location: {
    id: number
    name: string
    region: string
    address?: string
  }
  created_by: {
    name: string
    email: string
  }
  totals: {
    subtotal?: number
    tax_exclusive?: number
    nhil?: number
    getfund?: number
    vat?: number
    total_tax?: number
    invoice_total: number
    total_paid: number
    this_payment: number
    balance_remaining: number
  }
  all_payments: Array<{
    id: number
    amount: number
    payment_date: string
    payment_method: string
  }>
}

export default function PaymentReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const { toast } = useToast()
  const [receipt, setReceipt] = useState<ReceiptData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [emailDialogOpen, setEmailDialogOpen] = useState(false)
  const [emailAddress, setEmailAddress] = useState("")
  const [sendingEmail, setSendingEmail] = useState(false)
  const [paperSize, setPaperSize] = useState<"a4-landscape" | "a4-portrait">("a4-landscape")
  const [templateStyle, setTemplateStyle] = useState<"modern" | "classic" | "compact">("modern")
  const [printWithoutVat, setPrintWithoutVat] = useState(false)

  useEffect(() => {
    fetchReceipt()
  }, [resolvedParams.id])

  const fetchReceipt = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/payments/${resolvedParams.id}/receipt`)

      if (!response.ok) {
        throw new Error("Failed to fetch receipt")
      }

      const data = await response.json()
      if (data.success) {
        setReceipt(data.receipt)
        // Set client email as default
        setEmailAddress(data.receipt.client.email || "")
      } else {
        throw new Error(data.error || "Failed to load receipt")
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadPDF = async () => {
    try {
      const response = await fetch(`/api/payments/${resolvedParams.id}/receipt/pdf`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ paperSize, templateStyle, printWithoutVat }),
      })

      if (!response.ok) {
        throw new Error("Failed to generate PDF")
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `Payment_Receipt_${receipt?.payment.payment_number || resolvedParams.id}_${templateStyle}${printWithoutVat ? "_without_vat" : ""}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error("Error downloading PDF:", error)
      alert("Failed to download PDF. Please try again.")
    }
  }

  const handleEmailReceipt = () => {
    setEmailDialogOpen(true)
  }

  const sendEmail = async () => {
    if (!emailAddress || !emailAddress.includes("@")) {
      toast({
        variant: "destructive",
        title: "Invalid Email",
        description: "Please enter a valid email address",
      })
      return
    }

    try {
      setSendingEmail(true)
      const response = await fetch(`/api/payments/${resolvedParams.id}/email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: emailAddress }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "Email Sent Successfully",
          description: `Payment receipt has been sent to ${emailAddress}`,
        })
        setEmailDialogOpen(false)
      } else {
        throw new Error(data.error || "Failed to send email")
      }
    } catch (error: any) {
      console.error("Error sending email:", error)
      toast({
        variant: "destructive",
        title: "Email Failed",
        description: error.message || "Failed to send email. Please try again or contact support.",
      })
    } finally {
      setSendingEmail(false)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-96">
          <div className="text-muted-foreground">Loading receipt...</div>
        </div>
      </div>
    )
  }

  if (error || !receipt) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center h-96 space-y-4">
            <div className="text-destructive text-lg font-medium">Error Loading Receipt</div>
            <p className="text-muted-foreground">{error || "Receipt not found"}</p>
            <Button onClick={() => router.back()} variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const formatMoney = (value: number | undefined | null) =>
    (Number(value) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  const lineItemsSubtotal = receipt.totals?.subtotal || 0
  const taxExclusive = receipt.totals?.tax_exclusive || lineItemsSubtotal
  const nhil = receipt.totals?.nhil || 0
  const getfund = receipt.totals?.getfund || 0
  const vat = receipt.totals?.vat || 0
  const totalTax = receipt.totals?.total_tax || 0
  const displayTotal = printWithoutVat ? taxExclusive : receipt.totals?.invoice_total || 0
  const receiptCardClasses =
    templateStyle === "classic"
      ? "border-2 border-black shadow-none"
      : templateStyle === "compact"
        ? "border border-slate-200 shadow-sm"
        : "border border-emerald-200 shadow-lg shadow-emerald-100"

  return (
    <div className="container mx-auto p-6 space-y-6">
      <style jsx global>{`
        @media print {
          @page {
            size: A4 ${paperSize === "a4-landscape" ? "landscape" : "portrait"};
            margin: 12mm;
          }
          .no-print {
            display: none !important;
          }
          .receipt-print-area {
            box-shadow: none !important;
            border: none !important;
            margin: 0 !important;
            max-width: none !important;
          }
        }
      `}</style>

      {/* Action Bar - No Print */}
      <div className="no-print flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => router.back()} variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Payments
          </Button>
          <Button onClick={handleEmailReceipt} variant="outline">
            <Mail className="mr-2 h-4 w-4" />
            Email Receipt
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={paperSize} onValueChange={(value: "a4-landscape" | "a4-portrait") => setPaperSize(value)}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Paper Size" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="a4-landscape">A4 Landscape</SelectItem>
              <SelectItem value="a4-portrait">A4 Portrait</SelectItem>
            </SelectContent>
          </Select>

          <Select value={templateStyle} onValueChange={(value: "modern" | "classic" | "compact") => setTemplateStyle(value)}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Template" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="modern">Modern Template</SelectItem>
              <SelectItem value="classic">Classic Template</SelectItem>
              <SelectItem value="compact">Compact Template</SelectItem>
            </SelectContent>
          </Select>

          <label className="flex items-center gap-2 px-3 text-sm">
            <input
              type="checkbox"
              checked={printWithoutVat}
              onChange={(e) => setPrintWithoutVat(e.target.checked)}
              className="h-4 w-4"
            />
            Print without VAT & Taxes
          </label>

          <Button onClick={handleDownloadPDF} variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Download PDF
          </Button>
          <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print Receipt
          </Button>
        </div>
      </div>

      {/* Receipt Card - Printable - Matches Company Format */}
      <Card className={`receipt-container receipt-print-area mx-auto ${paperSize === "a4-landscape" ? "max-w-6xl" : "max-w-4xl"} ${receiptCardClasses}`}>
        <CardContent className={`${templateStyle === "compact" ? "p-6" : "p-8"} space-y-4`}>
          {/* Header with Logo */}
          <div className={`text-center space-y-3 pb-4 ${templateStyle === "modern" ? "border-b-2 border-emerald-600" : "border-b-2 border-black"}`}>
            <div className="flex items-center justify-center gap-3">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center ${templateStyle === "modern" ? "bg-emerald-100" : "bg-amber-100"}`}>
                <span className="text-3xl">🌿</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold uppercase">QUALITY CONTROL COMPANY LIMITED</h1>
                <h2 className="text-xl font-bold uppercase">(COCOBOD)</h2>
              </div>
            </div>
            <h3 className={`text-lg font-bold uppercase ${templateStyle === "modern" ? "text-emerald-700" : ""}`}>PAYMENT SUMMARY</h3>
          </div>

          {/* Client Name and GPS Location */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-semibold">Name of Client : </span>
              <span className="font-bold uppercase">{receipt.client.name}</span>
            </div>
            <div className="text-right">
              <span className="font-semibold">GPS LOCATION : {receipt.estimate.jcr_number || 'N/A'}</span>
            </div>
          </div>

          {/* Service Details Table */}
          <div className="border border-black">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-black">
                  <th className="text-left p-2 font-bold uppercase border-r border-black">Application Against</th>
                  <th className="text-left p-2 font-bold uppercase border-r border-black">Chemical Used</th>
                  <th className="text-center p-2 font-bold uppercase border-r border-black">Application Rate</th>
                  <th className="text-center p-2 font-bold uppercase border-r border-black">Rate Per Unit</th>
                  <th className="text-right p-2 font-bold uppercase">Amount</th>
                </tr>
              </thead>
              <tbody>
                {/* Parse line items from invoice if available */}
                {(() => {
                  try {
                    const lineItems = receipt.invoice.line_items || []
                    if (lineItems.length > 0) {
                      return lineItems.map((item: any, index: number) => {
                        // Use correct field names from estimate structure
                        const appAgainst = item.against || item.application_against || item.description || '-'
                        const chemical = item.chemical || item.chemical_name || item.name || '-'
                        const quantity = item.quantity || 0
                        const unit = item.unit || ''
                        const appRate = quantity ? `${quantity} ${unit}`.trim() : '-'
                        const unitCost = item.rate || item.rate_per_unit || item.unit_cost || 0
                        const amount = item.total_cost || (quantity * unitCost) || 0
                        
                        return (
                          <tr key={index} className="border-b border-black">
                            <td className="p-2 border-r border-black">{appAgainst}</td>
                            <td className="p-2 border-r border-black">{chemical}</td>
                            <td className="text-center p-2 border-r border-black">{appRate}</td>
                            <td className="text-center p-2 border-r border-black">{Number(unitCost).toFixed(2)}</td>
                            <td className="text-right p-2">{Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          </tr>
                        )
                      })
                    } else {
                      // Default placeholder rows
                      return Array(4).fill(0).map((_, index) => (
                        <tr key={index} className="border-b border-black">
                          <td className="p-2 border-r border-black">-</td>
                          <td className="p-2 border-r border-black">-</td>
                          <td className="text-center p-2 border-r border-black">-</td>
                          <td className="text-center p-2 border-r border-black">-</td>
                          <td className="text-right p-2">0.00</td>
                        </tr>
                      ))
                    }
                  } catch (error) {
                    return Array(4).fill(0).map((_, index) => (
                      <tr key={index} className="border-b border-black">
                        <td className="p-2 border-r border-black">-</td>
                        <td className="p-2 border-r border-black">-</td>
                        <td className="text-center p-2 border-r border-black">-</td>
                        <td className="text-center p-2 border-r border-black">-</td>
                        <td className="text-right p-2">0.00</td>
                      </tr>
                    ))
                  }
                })()}
              </tbody>
            </table>
          </div>

          {/* Payment Method and Account Details */}
          <div className="space-y-2 text-sm">
            <div>
              <span className="font-bold uppercase">Method of Payment: </span>
              <span className="uppercase">{receipt.payment.payment_method.replace("_", " ")}</span>
            </div>
            {receipt.payment.reference_number && (
              <div>
                <span className="font-bold uppercase">Account/Payment Details: </span>
                <span>{receipt.payment.reference_number}</span>
              </div>
            )}
            <div>
              <span className="font-bold uppercase italic">Payment Date: </span>
              <span>{format(new Date(receipt.payment.payment_date), "dd/MM/yy")}</span>
            </div>
          </div>

          {/* Financial Summary */}
          <div className="space-y-1 text-sm border-t-2 border-black pt-3">
            <div className="flex justify-end items-center">
              <span className="w-64 font-semibold uppercase">Line Items Subtotal</span>
              <span className="w-32 text-right">{formatMoney(lineItemsSubtotal)}</span>
            </div>
            <div className="flex justify-end items-center">
              <span className="w-64 font-bold uppercase">Sub Total</span>
              <span className="w-32 text-right font-bold">{formatMoney(taxExclusive)}</span>
            </div>
            {!printWithoutVat && (
              <>
                <div className="flex justify-end items-center text-xs">
                  <span className="w-64">(A) Tax Exclusive Total:</span>
                  <span className="w-32 text-right">{formatMoney(taxExclusive)}</span>
                </div>
                <div className="flex justify-end items-center text-xs">
                  <span className="w-64">(B) NHIL (2.5%):</span>
                  <span className="w-32 text-right">{formatMoney(nhil)}</span>
                </div>
                <div className="flex justify-end items-center text-xs">
                  <span className="w-64">(C) GETFund (2.5%):</span>
                  <span className="w-32 text-right">{formatMoney(getfund)}</span>
                </div>
                <div className="flex justify-end items-center text-xs">
                  <span className="w-64">(D) VAT (15%):</span>
                  <span className="w-32 text-right">{formatMoney(vat)}</span>
                </div>
                <div className="flex justify-end items-center text-xs">
                  <span className="w-64">Total Tax:</span>
                  <span className="w-32 text-right">{formatMoney(totalTax)}</span>
                </div>
              </>
            )}
            {receipt.invoice?.discount_percentage && receipt.invoice.discount_percentage > 0 && (
              <div className="flex justify-end items-center text-xs">
                <span className="w-64 italic">Discount ({receipt.invoice.discount_percentage}%)</span>
                <span className="w-32 text-right">{formatMoney(receipt.invoice.discount_amount || 0)}</span>
              </div>
            )}
            {receipt.invoice?.commission_percentage && receipt.invoice.commission_percentage > 0 && (
              <div className="flex justify-end items-center text-xs">
                <span className="w-64 italic">Commission ({receipt.invoice.commission_percentage}%)</span>
                <span className="w-32 text-right">{formatMoney(receipt.invoice.commission_amount || 0)}</span>
              </div>
            )}
            <div className="flex justify-end items-center border-t pt-2 mt-2">
              <span className="w-64 font-bold uppercase">{printWithoutVat ? "Total Without VAT & Taxes" : "Total Tax Inclusive"}</span>
              <span className="w-32 text-right font-bold">GHC {formatMoney(displayTotal)}</span>
            </div>
          </div>

          {/* Staff and Signature Section */}
          <div className="grid grid-cols-2 gap-8 text-sm border-t pt-4">
            <div className="space-y-1">
              <div>
                <span className="font-bold uppercase">Prepared By : </span>
              </div>
              <div className="italic">
                <span className="font-bold uppercase">Account Staff : </span>
                <span>{receipt.created_by.name}</span>
              </div>
              <div className="italic mt-4">
                <span className="font-bold uppercase">Marketing Officer In-Charge</span>
              </div>
              <div className="mt-6">
                <span className="font-semibold">Region/Location : </span>
                <span>{receipt.location.region}</span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="mt-12">
                <span className="font-semibold">Signature : </span>
                <span className="inline-block border-b border-dotted border-black w-48">................................................</span>
              </div>
            </div>
          </div>

          {/* Status and Team Assignment */}
          <div className="space-y-2 text-sm border-t pt-4">
            <div className="font-bold uppercase">
              STATUS OF SERVICE/PAYMENT : {(receipt.totals?.balance_remaining || 0) <= 0 ? 'PAYMENT EFFECTED BY CLIENT' : 'PARTIALLY PAID'}
            </div>
            <div className="flex justify-between items-center">
              <span className="font-bold uppercase">Team Assigned and Completion :</span>
              <span>- {format(new Date(receipt.invoice.created_at), "yyyy-MM-dd")}</span>
            </div>
          </div>

          {/* Remarks */}
          {receipt.payment.notes ? (
            <div className="text-sm border-t pt-3">
              <span className="font-bold uppercase">Remark : </span>
              <span>{receipt.payment.notes}</span>
            </div>
          ) : receipt.totals.balance_remaining > 0 ? (
            <div className="text-sm border-t pt-3">
              <span className="font-bold uppercase">Remark : </span>
              <span>Partial payment made. Balance remaining: GHS {receipt.totals.balance_remaining.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          ) : (
            <div className="text-sm border-t pt-3">
              <span className="font-bold uppercase">Remark : </span>
              <span>Full payment made</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Email Dialog */}
      <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Email Payment Receipt</DialogTitle>
            <DialogDescription>
              Send a copy of this payment receipt to the client&apos;s email address.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="client@example.com"
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                disabled={sendingEmail}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEmailDialogOpen(false)}
              disabled={sendingEmail}
            >
              Cancel
            </Button>
            <Button
              onClick={sendEmail}
              disabled={sendingEmail || !emailAddress}
            >
              {sendingEmail ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                "Send Email"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
