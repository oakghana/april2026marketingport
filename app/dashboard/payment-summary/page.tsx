"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Download, Calendar } from "lucide-react"
import { useAuth } from "@/lib/auth-context"

interface PaymentSummaryItem {
  invoiceId: string
  date: string
  client: string
  status: string
  estimateAmount: number
  invoiceAmount: number
  payment: number
  difference: number
  regionBy: string
  estimateNumber?: string
  jcrNumber?: string
  paymentDate?: string
}

export default function PaymentSummaryPage() {
  const { user } = useAuth()
  const [summaryData, setSummaryData] = useState<PaymentSummaryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [fromDate, setFromDate] = useState("")
  const [toDate, setToDate] = useState("")

  useEffect(() => {
    // Set default dates to show all records (no filtering)
    // User can optionally set dates to filter
    fetchPaymentSummary()
  }, [])

  useEffect(() => {
    // Refetch when dates change (if both are set)
    if (fromDate && toDate) {
      fetchPaymentSummary()
    }
  }, [fromDate, toDate])

  const fetchPaymentSummary = async () => {
    try {
      setLoading(true)
      
      // Only add date params if both dates are set
      const params = new URLSearchParams()
      if (fromDate && toDate) {
        params.append("from", fromDate)
        params.append("to", toDate)
      }

      const response = await fetch(`/api/payment-summary${params.toString() ? '?' + params : ''}`)
      if (!response.ok) {
        throw new Error("Failed to fetch payment summary")
      }

      const result = await response.json()
      setSummaryData(result.data || [])
    } catch (error) {
      console.error("[v0] Error fetching payment summary:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleExportToExcel = () => {
    // Create CSV content
    const headers = ["INVOICE ID", "DATE", "CLIENT", "STATUS", "ESTIMATE AMOUNT", "INVOICE AMOUNT", "PAYMENT", "DIFFERENCE", "REGION/BY"]
    const rows = summaryData.map((item) => [
      item.invoiceId,
      item.date,
      item.client,
      item.status,
      item.estimateAmount.toFixed(2),
      item.invoiceAmount.toFixed(2),
      item.payment.toFixed(2),
      item.difference.toFixed(2),
      item.regionBy,
    ])

    const csvContent = [headers.join(","), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(","))].join("\n")

    // Create and download file
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute("download", `payment_summary_${fromDate}_to_${toDate}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Payment Summary</h1>
            <p className="text-muted-foreground">Track payments from clients to invoices against marketing estimates</p>
          </div>
        </div>

        {/* Date Filter Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">FILTER PAYMENT SUMMARY BY DATE (Optional)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium mb-2 block">From</label>
                <div className="relative">
                  <Input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-full"
                    placeholder="Optional - Leave blank for all"
                  />
                  <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                </div>
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium mb-2 block">To</label>
                <div className="relative">
                  <Input 
                    type="date" 
                    value={toDate} 
                    onChange={(e) => setToDate(e.target.value)} 
                    className="w-full"
                    placeholder="Optional - Leave blank for all"
                  />
                  <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                </div>
              </div>
              {(fromDate || toDate) && (
                <Button
                  onClick={() => {
                    setFromDate("")
                    setToDate("")
                  }}
                  variant="outline"
                >
                  Clear Filters
                </Button>
              )}
              <Button
                onClick={handleExportToExcel}
                className="bg-cyan-500 hover:bg-cyan-600 text-white"
                disabled={loading || summaryData.length === 0}
              >
                <Download className="mr-2 h-4 w-4" />
                Export to Excel
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Payment Summary Table */}
        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center space-y-2">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
                  <p className="text-sm text-muted-foreground">Loading payment summary...</p>
                </div>
              </div>
            ) : summaryData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <p className="text-muted-foreground">
                  {fromDate || toDate 
                    ? "No payment records found for the selected date range." 
                    : "No payment records found."}
                </p>
                {(fromDate || toDate) && (
                  <Button
                    onClick={() => {
                      setFromDate("")
                      setToDate("")
                    }}
                    variant="outline"
                    size="sm"
                  >
                    Clear date filters to view all records
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="font-bold">INVOICE ID</TableHead>
                      <TableHead className="font-bold">DATE</TableHead>
                      <TableHead className="font-bold">CLIENT</TableHead>
                      <TableHead className="font-bold">STATUS</TableHead>
                      <TableHead className="font-bold">ESTIMATE AMOUNT</TableHead>
                      <TableHead className="font-bold">INVOICE AMOUNT</TableHead>
                      <TableHead className="font-bold">PAYMENT</TableHead>
                      <TableHead className="font-bold">BALANCE DUE</TableHead>
                      <TableHead className="font-bold">REGION/BY</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summaryData.map((item, index) => (
                      <TableRow key={index} className="hover:bg-muted/50">
                        <TableCell className="font-medium text-amber-600">{item.invoiceId}</TableCell>
                        <TableCell>{item.date}</TableCell>
                        <TableCell>{item.client}</TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              item.status === "PAYMENT EFFECTED"
                                ? "bg-green-100 text-green-800"
                                : item.status === "PARTIALLY PAID"
                                  ? "bg-yellow-100 text-yellow-800"
                                  : item.status === "INVOICE RAISED AND SENT TO CLIENT"
                                    ? "bg-blue-100 text-blue-800"
                                    : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {item.status}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="font-medium text-blue-600">GH₵ {item.estimateAmount.toFixed(2)}</span>
                        </TableCell>
                        <TableCell>
                          <span className="font-medium">GH₵ {item.invoiceAmount.toFixed(2)}</span>
                        </TableCell>
                        <TableCell>
                          <span className="font-semibold text-green-600">GH₵ {item.payment.toFixed(2)}</span>
                        </TableCell>
                        <TableCell>
                          {item.difference === 0 ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-green-100 text-green-800">
                              PAID
                            </span>
                          ) : (
                            <span className="font-semibold text-red-600">
                              GH₵ {item.difference.toFixed(2)}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>{item.regionBy}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Summary Stats */}
        {!loading && summaryData.length > 0 && (
          <div className="grid gap-4 md:grid-cols-5">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Invoices</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{summaryData.length}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Estimate Amount</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  GH₵ {summaryData.reduce((sum, item) => sum + item.estimateAmount, 0).toFixed(2)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Invoice Amount</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  GH₵ {summaryData.reduce((sum, item) => sum + item.invoiceAmount, 0).toFixed(2)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Payments Received</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  GH₵ {summaryData.reduce((sum, item) => sum + item.payment, 0).toFixed(2)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Difference</CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${summaryData.reduce((sum, item) => sum + item.difference, 0) !== 0 ? 'text-red-600' : 'text-gray-600'}`}>
                  GH₵ {summaryData.reduce((sum, item) => sum + item.difference, 0).toFixed(2)}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
