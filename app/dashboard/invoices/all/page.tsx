"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ChevronDown, Download, Eye, Edit, Trash2, Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import { generateInvoicePDF } from "@/lib/invoice-pdf"

export default function AllInvoicesPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [searchTerm, setSearchTerm] = useState("")
  const [entriesPerPage, setEntriesPerPage] = useState("10")
  const [invoices, setInvoices] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchInvoices() {
      try {
        const response = await fetch("/api/invoices")
        const result = await response.json()
        
        if (!response.ok) {
          throw new Error(result.error || "Failed to fetch invoices")
        }
        
        // Map the API response to the expected format
        const mappedData = (result.invoices || []).map((invoice: any) => ({
          id: invoice.id,
          invoiceNumber: invoice.invoice_number,
          clientName: invoice.client?.name || invoice.client_name,
          estimateNumber: invoice.estimate?.estimate_number || invoice.estimate_number,
          jcrNumber: invoice.estimate?.jcr_number || invoice.jcr_number,
          amount: invoice.total_amount,
          status: invoice.status,
          paymentStatus: invoice.payment_status,
          date: invoice.invoice_date,
          dueDate: invoice.due_date,
          location: invoice.location?.name,
          preparedBy: invoice.prepared_by_user?.full_name,
          discount: invoice.discount_percentage || 0,
          commission: invoice.commission_percentage || 0,
        }))
        
        setInvoices(mappedData)
      } catch (error) {
        console.error("[v0] Error fetching invoices:", error)
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to load invoices. Please try again.",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }
    fetchInvoices()
  }, [toast])

  const filteredInvoices = invoices.filter(
    (invoice) =>
      invoice.clientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoice.invoiceNumber?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const handleAction = async (action: string, invoiceId: string) => {
    const invoice = filteredInvoices.find((inv) => inv.id === invoiceId)
    if (!invoice) return

    switch (action) {
      case "payment":
        router.push(`/dashboard/payments/new?invoiceId=${invoiceId}`)
        break
      case "view":
        router.push(`/dashboard/invoices/${invoiceId}`)
        break
      case "edit":
        router.push(`/dashboard/invoices/${invoiceId}/edit`)
        break
      case "pdf":
        // Fetch full invoice details before generating PDF
        try {
          const response = await fetch(`/api/invoices/${invoiceId}`)
          const result = await response.json()
          
          if (!response.ok || !result.success) {
            throw new Error(result.error || "Failed to fetch invoice details")
          }
          
          // Map the full invoice data to PDF format
          const fullInvoice = {
            id: result.invoice.id,
            invoiceNumber: result.invoice.invoice_number,
            requestId: result.invoice.pest_request_id || "",
            clientName: result.invoice.client_name || result.invoice.client?.name || "Unknown Client",
            clientEmail: result.invoice.client_email || result.invoice.client?.email || "",
            date: result.invoice.invoice_date,
            dueDate: result.invoice.due_date,
            subtotal: result.invoice.subtotal || 0,
            discount: result.invoice.discount_percentage || 0,
            discountAmount: result.invoice.discount_amount || 0,
            commission: result.invoice.commission_percentage || 0,
            commissionAmount: result.invoice.commission_amount || 0,
            totalAmount: result.invoice.total_amount || 0,
            status: result.invoice.status,
            createdBy: result.invoice.prepared_by_name || "Unknown",
            createdAt: result.invoice.created_at,
            location: result.invoice.location_name || result.invoice.estimate?.locations?.name || "",
            region: result.invoice.location_region || result.invoice.estimate?.locations?.region || "",
            jcrNumber: result.invoice.jcr_number || result.invoice.estimate?.jcr_number || result.invoice.extra?.jcr_number || "",
            estimateId: result.invoice.estimate_id,
            pestRequestId: result.invoice.pest_request_id,
            lineItems: (result.invoice.line_items || []).map((item: any) => ({
              id: item.id || Math.random().toString(),
              description: item.description || item.chemical_name || "",
              quantity: item.quantity || 0,
              unitPrice: item.unit_price || item.unit_cost || 0,
              total: item.total || item.total_cost || 0,
            })),
          }
          
          generateInvoicePDF(fullInvoice)
          toast({ title: "Generating PDF", description: "Your invoice PDF is being generated" })
        } catch (error) {
          console.error("[Invoice PDF] Error:", error)
          toast({ 
            title: "Error", 
            description: error instanceof Error ? error.message : "Failed to generate PDF",
            variant: "destructive" 
          })
        }
        break
      case "delete":
        toast({ title: "Delete Invoice", description: "Invoice deletion functionality" })
        break
      default:
        break
    }
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading invoices...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-2xl font-semibold text-gray-700">List of All Invoices Raised</h1>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-50 bg-transparent">
              All Invoice List
            </Button>
          </div>

          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Show</span>
              <Select value={entriesPerPage} onValueChange={setEntriesPerPage}>
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-sm text-gray-600">entries</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Search:</span>
              <Input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-64"
                placeholder="Search invoices..."
              />
            </div>
          </div>

          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">INVOICE DATE</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">CLIENT</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">MARKETING TOTAL</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">DISCOUNTED?</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">DISC%</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">COMM%</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">JCR NO</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">STATUS</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Take Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map((invoice, index) => (
                  <tr key={invoice.id} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                    <td className="px-4 py-3 text-sm text-gray-700">{invoice.date}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{invoice.clientName}</td>
                    <td className="px-4 py-3 text-sm text-gray-700"></td>
                    <td className="px-4 py-3 text-sm text-gray-700">{invoice.discount > 0 ? "YES" : "NO"}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {invoice.discount > 0 ? `${invoice.discount}%` : ""}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {invoice.commission > 0 ? `${invoice.commission}%` : ""}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{invoice.jcrNumber}</td>
                    <td className="px-4 py-3 text-sm text-gray-700 uppercase">{invoice.status.replace("_", " ")}</td>
                    <td className="px-4 py-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm">
                            Select Action <ChevronDown className="ml-1 h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleAction("payment", invoice.id)}>
                            Make Payment
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleAction("view", invoice.id)}>
                            <Eye className="mr-2 h-4 w-4" />
                            View Invoice
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleAction("edit", invoice.id)}>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit Invoice
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleAction("pdf", invoice.id)}>
                            <Download className="mr-2 h-4 w-4" />
                            Download PDF
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleAction("delete", invoice.id)} className="text-red-600">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
            <div>
              Showing 1 to {Math.min(Number.parseInt(entriesPerPage), filteredInvoices.length)} of{" "}
              {filteredInvoices.length} entries
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled>
                Previous
              </Button>
              <Button variant="outline" size="sm" className="bg-cyan-500 text-white hover:bg-cyan-600">
                1
              </Button>
              <Button variant="outline" size="sm">
                Next
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
