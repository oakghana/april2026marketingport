"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { useRouter } from "next/navigation"
import { FileText, Download, Eye, Search, Filter, Printer } from "lucide-react"
import { format } from "date-fns"

interface Payment {
  id: number
  payment_number: string
  amount?: number // Old schema
  amount_paid?: number // New schema
  payment_method: string
  payment_date: string
  status: string
  created_at: string
  reference_number?: string
  invoice: {
    id: number
    invoice_number: string
    total_amount: number
    client: {
      name: string
      email: string
    }
    estimate: {
      estimate_number: string
      jcr_number: string
      location: {
        name: string
        region: string
      }
    }
  }
  created_by_name: string
  total_paid: number
  balance_remaining: number
}

export default function PaymentReceiptsPage() {
  const router = useRouter()
  const [payments, setPayments] = useState<Payment[]>([])
  const [filteredPayments, setFilteredPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [methodFilter, setMethodFilter] = useState<string>("all")

  useEffect(() => {
    fetchPayments()
  }, [])

  useEffect(() => {
    filterPayments()
  }, [searchTerm, statusFilter, methodFilter, payments])

  const fetchPayments = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/payments", {
        credentials: 'include'
      })
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error("Payment API Error:", {
          status: response.status,
          statusText: response.statusText,
          error: errorData
        })
        throw new Error(errorData.error || `Failed to fetch payments (${response.status})`)
      }

      const data = await response.json()
      console.log("Payment data received:", data)
      setPayments(data.payments || [])
      setFilteredPayments(data.payments || [])
    } catch (error) {
      console.error("Error fetching payments:", error)
    } finally {
      setLoading(false)
    }
  }

  const filterPayments = () => {
    let filtered = [...payments]

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (payment) =>
          payment.payment_number.toLowerCase().includes(term) ||
          payment.invoice?.invoice_number?.toLowerCase().includes(term) ||
          payment.invoice?.client?.name?.toLowerCase().includes(term) ||
          payment.invoice?.estimate?.jcr_number?.toLowerCase().includes(term)
      )
    }

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((payment) => payment.status === statusFilter)
    }

    // Payment method filter
    if (methodFilter !== "all") {
      filtered = filtered.filter((payment) => payment.payment_method === methodFilter)
    }

    setFilteredPayments(filtered)
  }

  const viewReceipt = (paymentId: number) => {
    router.push(`/dashboard/payments/${paymentId}/receipt`)
  }

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; className: string }> = {
      completed: { label: "Completed", className: "bg-green-100 text-green-800" },
      pending: { label: "Pending", className: "bg-yellow-100 text-yellow-800" },
      failed: { label: "Failed", className: "bg-red-100 text-red-800" },
    }

    const config = statusConfig[status] || { label: status, className: "bg-gray-100 text-gray-800" }

    return (
      <Badge className={config.className} variant="outline">
        {config.label}
      </Badge>
    )
  }

  const getPaymentMethodBadge = (method: string) => {
    const methodConfig: Record<string, { icon: string; className: string }> = {
      cash: { icon: "💵", className: "bg-green-50 text-green-700" },
      momo: { icon: "📱", className: "bg-orange-50 text-orange-700" },
      cheque: { icon: "📄", className: "bg-blue-50 text-blue-700" },
      bank_transfer: { icon: "🏦", className: "bg-purple-50 text-purple-700" },
      card: { icon: "💳", className: "bg-indigo-50 text-indigo-700" },
    }

    const config = methodConfig[method] || { icon: "💰", className: "bg-gray-50 text-gray-700" }

    return (
      <Badge className={config.className} variant="outline">
        {config.icon} {method.replace("_", " ").toUpperCase()}
      </Badge>
    )
  }

  const calculateStats = () => {
    const totalAmount = filteredPayments.reduce((sum, p) => sum + Number(p.amount), 0)
    const completedPayments = filteredPayments.filter((p) => p.status === "completed").length
    const totalPayments = filteredPayments.length

    return {
      totalAmount,
      completedPayments,
      totalPayments,
      pendingPayments: totalPayments - completedPayments,
    }
  }

  const stats = calculateStats()

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payment Receipts</h1>
          <p className="text-muted-foreground">View and generate payment receipts</p>
        </div>
        <Button onClick={fetchPayments} variant="outline">
          <Search className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Payments</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalPayments}</div>
            <p className="text-xs text-muted-foreground">All payment records</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Amount</CardTitle>
            <Download className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">GH₵ {stats.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground">Total collected</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.completedPayments}</div>
            <p className="text-xs text-muted-foreground">Successful payments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Filter className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.pendingPayments}</div>
            <p className="text-xs text-muted-foreground">Awaiting confirmation</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filter Payments</CardTitle>
          <CardDescription>Search and filter payment records</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <label className="text-sm font-medium">Search</label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Payment #, Invoice #, Client, JCR..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Payment Method</label>
              <Select value={methodFilter} onValueChange={setMethodFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Methods</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="momo">Mobile Money</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Records ({filteredPayments.length})</CardTitle>
          <CardDescription>All payment transactions with receipt generation</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-muted-foreground">Loading payments...</div>
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <FileText className="h-12 w-12 text-muted-foreground" />
              <div className="text-center">
                <p className="text-lg font-medium">No payments found</p>
                <p className="text-sm text-muted-foreground">
                  {searchTerm || statusFilter !== "all" || methodFilter !== "all"
                    ? "Try adjusting your filters"
                    : "No payment records available"}
                </p>
              </div>
              {(searchTerm || statusFilter !== "all" || methodFilter !== "all") && (
                <Button
                  onClick={() => {
                    setSearchTerm("")
                    setStatusFilter("all")
                    setMethodFilter("all")
                  }}
                  variant="outline"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Payment #</TableHead>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>JCR #</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Balance</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPayments.map((payment) => (
                    <TableRow key={payment.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium text-amber-600">
                        {payment.payment_number}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {payment.invoice?.invoice_number || "N/A"}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="font-medium">{payment.invoice?.client?.name || "Unknown"}</div>
                          <div className="text-xs text-muted-foreground">
                            {payment.invoice?.client?.email || ""}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {payment.invoice?.estimate?.jcr_number || "-"}
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold text-green-600">
                          GH₵ {Number(payment.amount_paid || payment.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </TableCell>
                      <TableCell>{getPaymentMethodBadge(payment.payment_method)}</TableCell>
                      <TableCell>
                        {payment.payment_date
                          ? format(new Date(payment.payment_date), "MMM dd, yyyy")
                          : "N/A"}
                      </TableCell>
                      <TableCell>{getStatusBadge(payment.status)}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {payment.invoice?.estimate?.location?.name || "N/A"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {payment.invoice?.estimate?.location?.region || ""}
                        </div>
                      </TableCell>
                      <TableCell>
                        {payment.balance_remaining <= 0 ? (
                          <Badge className="bg-green-100 text-green-800">Paid</Badge>
                        ) : (
                          <div className="text-sm text-red-600 font-medium">
                            GH₵ {payment.balance_remaining.toFixed(2)}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            onClick={() => viewReceipt(payment.id)}
                            size="sm"
                            variant="outline"
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View Receipt
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
