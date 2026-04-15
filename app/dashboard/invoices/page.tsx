"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Plus,
  Loader2,
  Eye,
  Edit,
  DollarSign,
  FileText,
  Mail,
  Search,
  Download,
  Filter,
  Clock,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Smartphone,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"

interface Invoice {
  id: number
  invoice_number: string
  client_id: number
  total_amount: number
  status: string
  due_date: string
  invoice_date: string
  created_at: string
  estimate_id: number
  discount_percentage: number
  commission_percentage: number
  location_id: string
  client?: {
    name: string
    email: string
    phone: string
  }
  estimate?: {
    estimate_number: string
    jcr_number: string
  }
  location?: {
    name: string
  }
  prepared_by_user?: {
    full_name: string
  }
}


export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [filteredInvoices, setFilteredInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [userRole, setUserRole] = useState("")
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({
    key: "invoice_date",
    direction: "desc",
  })
  const [pendingEstimatesCount, setPendingEstimatesCount] = useState(0)
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    fetchInvoices()
    fetchPendingEstimatesCount()
  }, [])

  useEffect(() => {
    filterInvoices()
  }, [invoices, searchTerm, statusFilter])

  const fetchInvoices = async () => {
    try {
      const response = await fetch("/api/invoices", {
        cache: "no-store", // Disable caching to ensure fresh data
      })
      const data = await response.json()

      console.log("[Invoices Page] Fetched data:", {
        success: data.success,
        invoiceCount: data.invoices?.length || 0,
        invoices: data.invoices
      })

      if (data.success) {
        setInvoices(data.invoices || [])
      } else {
        throw new Error(data.error)
      }
    } catch (error: any) {
      console.error("Error fetching invoices:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to load invoices",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchPendingEstimatesCount = async () => {
    try {
      const response = await fetch("/api/invoices/pending-estimates")
      const result = await response.json()

      if (result.success) {
        setPendingEstimatesCount(result.summary?.total || 0)
        setUserRole(result.userRole || "")
      }
    } catch (error) {
      // Silent fail for pending estimates - not critical for main invoices page
      console.error("Error fetching pending estimates count:", error)
    }
  }

  const filterInvoices = () => {
    let filtered = invoices

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((inv) => inv.status === statusFilter)
    }

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (inv) =>
          inv.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
          inv.client?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          inv.estimate?.jcr_number?.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    setFilteredInvoices(filtered)
  }

  const handleSort = (columnKey: string) => {
    setSortConfig((prev) => {
      if (prev.key === columnKey) {
        return {
          key: columnKey,
          direction: prev.direction === "asc" ? "desc" : "asc",
        }
      }
      return { key: columnKey, direction: "asc" }
    })
  }

  const getInvoiceSortValue = (invoice: Invoice, key: string) => {
    switch (key) {
      case "invoice_number":
        return invoice.invoice_number || ""
      case "invoice_date":
        return invoice.invoice_date || invoice.created_at || ""
      case "client_name":
        return invoice.client?.name || ""
      case "jcr_number":
        return invoice.estimate?.jcr_number || ""
      case "total_amount":
        return Number(invoice.total_amount) || 0
      case "discount_percentage":
        return Number(invoice.discount_percentage) || 0
      case "commission_percentage":
        return Number(invoice.commission_percentage) || 0
      case "status":
        return invoice.status || ""
      case "due_date":
        return invoice.due_date || ""
      default:
        return ""
    }
  }

  const sortedInvoices = [...filteredInvoices].sort((a, b) => {
    const { key, direction } = sortConfig
    const aValue = getInvoiceSortValue(a, key)
    const bValue = getInvoiceSortValue(b, key)

    const compareNumbers = (x: number, y: number) => (x - y) * (direction === "asc" ? 1 : -1)
    const compareStrings = (x: string, y: string) =>
      x.localeCompare(y, undefined, { sensitivity: "base" }) * (direction === "asc" ? 1 : -1)

    if (typeof aValue === "number" || typeof bValue === "number") {
      return compareNumbers(Number(aValue) || 0, Number(bValue) || 0)
    }

    if (key === "invoice_date" || key === "due_date") {
      return compareNumbers(new Date(aValue as string).getTime(), new Date(bValue as string).getTime())
    }

    return compareStrings(String(aValue), String(bValue))
  })

  const renderSortIcon = (columnKey: string) => {
    if (sortConfig.key !== columnKey) {
      return <ArrowUpDown className="ml-1 h-3 w-3 text-muted-foreground" />
    }
    return sortConfig.direction === "asc" ? (
      <ArrowUp className="ml-1 h-3 w-3 text-muted-foreground" />
    ) : (
      <ArrowDown className="ml-1 h-3 w-3 text-muted-foreground" />
    )
  }

  const getStatusBadge = (status: string) => {
    const config: Record<string, { label: string; className: string }> = {
      draft: { label: "Draft", className: "bg-gray-500" },
      sent: { label: "Sent", className: "bg-blue-500" },
      paid: { label: "Paid", className: "bg-green-600" },
      partially_paid: { label: "Partially Paid", className: "bg-yellow-500" },
      overdue: { label: "Overdue", className: "bg-red-500" },
    }
    const { label, className } = config[status] || { label: status, className: "bg-gray-400" }
    return (
      <Badge className={`${className} text-white`}>
        {label}
      </Badge>
    )
  }

  const handleGeneratePDF = async (invoice: Invoice) => {
    try {
      toast({
        title: "Generating PDF",
        description: "Creating invoice PDF...",
      })

      const response = await fetch(`/api/invoices/${invoice.id}/pdf`, {
        method: "POST",
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `${invoice.invoice_number}.pdf`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)

        toast({
          title: "Success",
          description: "PDF downloaded successfully",
        })
      } else {
        throw new Error("Failed to generate PDF")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate PDF",
        variant: "destructive",
      })
    }
  }

  const handleSendMomoRequest = async (invoice: Invoice) => {
    const paymentUrl = `${window.location.origin}/pay/${invoice.id}`

    if (navigator?.clipboard) {
      navigator.clipboard.writeText(paymentUrl).catch(() => {})
    }

    toast({
      title: "Opening Payment Page",
      description: "The in-app MoMo payment page is opening now. The payment link has also been copied.",
    })

    router.push(`/pay/${invoice.id}`)
  }

  const handleOpenKowriMarketplace = async (invoice: Invoice) => {
    const paymentUrl = `${window.location.origin}/pay/${invoice.id}`

    if (navigator?.clipboard) {
      navigator.clipboard.writeText(paymentUrl).catch(() => {})
    }

    toast({
      title: "Opening Kowri Marketplace",
      description: `Testing mode enabled for ${invoice.invoice_number}. If your Tampermonkey script is active, the hosted form should auto-fill after opening.`,
    })

    router.push(`/pay/${invoice.id}`)
  }

  const handleEmailInvoice = async (invoice: Invoice) => {
    if (!invoice.client?.email) {
      toast({
        title: "Error",
        description: "Client email not available",
        variant: "destructive",
      })
      return
    }

    try {
      toast({
        title: "Sending Email",
        description: `Sending invoice to ${invoice.client.email}...`,
      })

      const response = await fetch(`/api/invoices/${invoice.id}/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: invoice.client.email }),
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: "Success",
          description: `Invoice emailed to ${invoice.client.email}`,
        })
      } else {
        throw new Error(data.error)
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to send email",
        variant: "destructive",
      })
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">All Invoices</h1>
          <p className="text-muted-foreground mt-1">Manage and track all raised invoices</p>
        </div>
        <Link href="/dashboard/invoices/raise">
          <Button className="bg-purple-600 hover:bg-purple-700">
            <Plus className="mr-2 h-4 w-4" />
            Raise New Invoice
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{invoices.length}</div>
            <p className="text-xs text-muted-foreground">Total Invoices</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-green-600">
              {invoices.filter((i) => i.status === "paid").length}
            </div>
            <p className="text-xs text-muted-foreground">Paid</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-blue-600">
              {invoices.filter((i) => i.status === "sent").length}
            </div>
            <p className="text-xs text-muted-foreground">Sent/Pending</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-gray-600">
              {invoices.filter((i) => i.status === "draft").length}
            </div>
            <p className="text-xs text-muted-foreground">Draft</p>
          </CardContent>
        </Card>
      </div>

      {/* Pending Estimates Summary - Only for Accounts Users */}
      {(userRole === "accounts" || userRole === "regional-accounts") && pendingEstimatesCount > 0 && (
        <Card className="border-orange-200 bg-orange-50 dark:bg-orange-950 dark:border-orange-800">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-orange-100 dark:bg-orange-900">
                  <Clock className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-orange-900 dark:text-orange-100">
                    {pendingEstimatesCount} estimates ready for invoice generation
                  </p>
                  <p className="text-xs text-orange-700 dark:text-orange-300">
                    Estimates with JCR numbers awaiting invoice processing
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" size="sm" className="border-orange-300 text-orange-700 hover:bg-orange-100 dark:border-orange-700 dark:text-orange-300 dark:hover:bg-orange-900">
                <Link href="/dashboard/invoices/pending">
                  View Pending
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by invoice number, client, or JCR number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="sm:w-48">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="partially_paid">Partially Paid</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Invoices Table */}
      <Card>
        <CardHeader>
          <CardTitle>Invoice List</CardTitle>
          <CardDescription>
            Showing {sortedInvoices.length} of {invoices.length} invoices
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>
                    <button
                      className="flex items-center font-semibold"
                      onClick={() => handleSort("invoice_number")}
                      type="button"
                    >
                      Invoice #
                      {renderSortIcon("invoice_number")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center font-semibold"
                      onClick={() => handleSort("invoice_date")}
                      type="button"
                    >
                      Date
                      {renderSortIcon("invoice_date")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center font-semibold"
                      onClick={() => handleSort("client_name")}
                      type="button"
                    >
                      Client
                      {renderSortIcon("client_name")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center font-semibold"
                      onClick={() => handleSort("jcr_number")}
                      type="button"
                    >
                      JCR No.
                      {renderSortIcon("jcr_number")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center font-semibold"
                      onClick={() => handleSort("total_amount")}
                      type="button"
                    >
                      Amount
                      {renderSortIcon("total_amount")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center font-semibold"
                      onClick={() => handleSort("discount_percentage")}
                      type="button"
                    >
                      Discount
                      {renderSortIcon("discount_percentage")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center font-semibold"
                      onClick={() => handleSort("commission_percentage")}
                      type="button"
                    >
                      Commission
                      {renderSortIcon("commission_percentage")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center font-semibold"
                      onClick={() => handleSort("status")}
                      type="button"
                    >
                      Status
                      {renderSortIcon("status")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center font-semibold"
                      onClick={() => handleSort("due_date")}
                      type="button"
                    >
                      Due Date
                      {renderSortIcon("due_date")}
                    </button>
                  </TableHead>
                  <TableHead className="font-semibold text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedInvoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="py-8 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <FileText className="h-12 w-12 text-gray-300" />
                        <p className="font-medium">No invoices found</p>
                        <p className="text-sm">Try adjusting your filters or create a new invoice</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedInvoices.map((invoice) => (
                    <TableRow key={invoice.id} className="hover:bg-gray-50">
                      <TableCell>
                        <span className="font-mono text-sm font-medium">{invoice.invoice_number}</span>
                      </TableCell>
                      <TableCell>
                        {invoice.invoice_date
                          ? new Date(invoice.invoice_date).toLocaleDateString()
                          : new Date(invoice.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{invoice.client?.name || "N/A"}</p>
                          <p className="text-xs text-gray-500">{invoice.client?.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-sm">{invoice.estimate?.jcr_number || "N/A"}</span>
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold text-green-700">
                          GHS {invoice.total_amount?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}
                        </span>
                      </TableCell>
                      <TableCell>
                        {invoice.discount_percentage > 0 ? (
                          <Badge variant="secondary">{invoice.discount_percentage}%</Badge>
                        ) : (
                          <span className="text-gray-400 text-sm">None</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {invoice.commission_percentage > 0 ? (
                          <Badge variant="default" className="bg-blue-600">{invoice.commission_percentage}%</Badge>
                        ) : (
                          <span className="text-gray-400 text-sm">None</span>
                        )}
                      </TableCell>
                      <TableCell>{getStatusBadge(invoice.status)}</TableCell>
                      <TableCell>
                        {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : "N/A"}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm">
                              Actions
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onClick={() => router.push(`/dashboard/invoices/${invoice.id}`)}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Invoice
                            </DropdownMenuItem>
                            {invoice.status === "draft" && (
                              <DropdownMenuItem onClick={() => router.push(`/dashboard/invoices/${invoice.id}/edit`)}>
                                <Edit className="h-4 w-4 mr-2" />
                                Edit Invoice
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => router.push(`/dashboard/payments/new?invoiceId=${invoice.id}`)}>
                              <DollarSign className="h-4 w-4 mr-2" />
                              Make Payment
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleSendMomoRequest(invoice)}>
                              <Smartphone className="h-4 w-4 mr-2" />
                              Open MoMo Payment Page
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleOpenKowriMarketplace(invoice)}>
                              <Smartphone className="h-4 w-4 mr-2" />
                              Open Kowri Marketplace for Testing
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleGeneratePDF(invoice)}>
                              <Download className="h-4 w-4 mr-2" />
                              Generate PDF
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEmailInvoice(invoice)}>
                              <Mail className="h-4 w-4 mr-2" />
                              Email to Client
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
