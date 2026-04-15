"use client"

import { useEffect, useMemo, useState } from "react"
import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useToast } from "@/hooks/use-toast"
import { generateBusinessCardReportPDF } from "@/lib/pdf-templates"
import { BarChart3, CheckCircle2, Clock3, CreditCard, Download, FileText, Loader2, Wallet } from "lucide-react"

interface CardReportItem {
  id: string
  request_number?: string
  employee_name?: string
  job_title?: string
  department?: string
  quantity?: string
  phone?: string
  email?: string
  card_type?: string
  urgency?: string
  purpose?: string
  design_notes?: string
  amount?: number
  status?: string
  created_at: string
}

interface CardReportSummary {
  total: number
  total_amount?: number
  by_status: Record<string, number>
  by_card_type: Record<string, number>
  by_urgency?: Record<string, number>
}

export default function ReportsPage() {
  const { toast } = useToast()
  const [requests, setRequests] = useState<CardReportItem[]>([])
  const [summary, setSummary] = useState<CardReportSummary>({
    total: 0,
    total_amount: 0,
    by_status: {},
    by_card_type: {},
    by_urgency: {},
  })
  const [statusFilter, setStatusFilter] = useState("all")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [loading, setLoading] = useState(true)

  const fetchReport = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()

      if (statusFilter !== "all") params.set("status", statusFilter)
      if (startDate) params.set("startDate", startDate)
      if (endDate) params.set("endDate", endDate)

      const response = await fetch(`/api/reports/card-requests?${params.toString()}`)
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Failed to load card request report")
      }

      setRequests(result.data || [])
      setSummary(result.summary || { total: 0, total_amount: 0, by_status: {}, by_card_type: {}, by_urgency: {} })
    } catch (error: any) {
      toast({
        title: "Report error",
        description: error.message || "Unable to load the card request report.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReport()
  }, [])

  const pendingCount = useMemo(
    () => Object.entries(summary.by_status).reduce((count, [status, value]) => count + (status.toLowerCase() === "pending" ? value : 0), 0),
    [summary.by_status],
  )

  const completedCount = useMemo(
    () =>
      Object.entries(summary.by_status).reduce(
        (count, [status, value]) => count + (["approved", "completed"].includes(status.toLowerCase()) ? value : 0),
        0,
      ),
    [summary.by_status],
  )

  const topCardType = useMemo(() => {
    const [firstType] = Object.entries(summary.by_card_type).sort((a, b) => b[1] - a[1])
    return firstType?.[0] || "N/A"
  }, [summary.by_card_type])

  const handleExportCSV = () => {
    const params = new URLSearchParams({ format: "csv" })
    if (statusFilter !== "all") params.set("status", statusFilter)
    if (startDate) params.set("startDate", startDate)
    if (endDate) params.set("endDate", endDate)

    window.open(`/api/reports/card-requests?${params.toString()}`, "_blank")
  }

  const handleExportPDF = () => {
    const html = generateBusinessCardReportPDF({
      requests,
      summary,
      filters: { status: statusFilter, startDate, endDate },
      generatedAt: new Date().toISOString(),
    })

    const printWindow = window.open("", "_blank")
    if (printWindow) {
      printWindow.document.write(html)
      printWindow.document.close()
      printWindow.focus()
    }
  }

  const clearFilters = () => {
    setStatusFilter("all")
    setStartDate("")
    setEndDate("")
    setTimeout(() => fetchReport(), 0)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Business Card Reports</h1>
          <p className="text-muted-foreground">Classic report view using only the submitted card request form details.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={handleExportPDF}>
            <FileText className="mr-2 h-4 w-4" />
            Export PDF
          </Button>
          <Button variant="outline" onClick={handleExportCSV}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Requests</CardDescription>
            <CardTitle className="text-3xl">{summary.total}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">All visible card form submissions</CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pending Action</CardDescription>
            <CardTitle className="flex items-center gap-2 text-3xl">
              <Clock3 className="h-5 w-5 text-amber-500" />
              {pendingCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">Awaiting approval or fulfilment</CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Approved / Completed</CardDescription>
            <CardTitle className="flex items-center gap-2 text-3xl">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              {completedCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">Closed-out production requests</CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Estimated Value</CardDescription>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Wallet className="h-5 w-5 text-primary" />
              {new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS" }).format(Number(summary.total_amount || 0))}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">Most requested type: {topCardType}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Report filters
          </CardTitle>
          <CardDescription>Filter the card request report by workflow status and submission date.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Start date</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label>End date</Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>

            <div className="flex items-end gap-2">
              <Button onClick={fetchReport} className="flex-1">Apply</Button>
              <Button variant="outline" onClick={clearFilters}>Clear</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Submitted card requests</CardTitle>
          <CardDescription>A clean operational report generated directly from the business card request form.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading report data...
            </div>
          ) : requests.length === 0 ? (
            <div className="rounded-lg border border-dashed p-10 text-center">
              <h3 className="text-lg font-semibold">No card requests found</h3>
              <p className="mt-2 text-sm text-muted-foreground">Adjust the filters or submit a new business card request to populate this report.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Request No.</TableHead>
                    <TableHead>Employee</TableHead>
                    <TableHead>Job Title</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Card Type</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Purpose</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Submitted</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">{request.request_number || `CARD-${request.id.slice(0, 8).toUpperCase()}`}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{request.employee_name || "Not provided"}</div>
                          <div className="text-xs text-muted-foreground">{request.email || "No email provided"}</div>
                        </div>
                      </TableCell>
                      <TableCell>{request.job_title || "Not provided"}</TableCell>
                      <TableCell>{request.department || "Not provided"}</TableCell>
                      <TableCell>{request.card_type || "Not provided"}</TableCell>
                      <TableCell>{request.quantity || "-"}</TableCell>
                      <TableCell>{request.phone || "Not provided"}</TableCell>
                      <TableCell className="max-w-xs truncate">{request.purpose || request.design_notes || "Not provided"}</TableCell>
                      <TableCell>
                        <Badge variant={request.status?.toLowerCase() === "rejected" ? "destructive" : request.status?.toLowerCase() === "pending" ? "secondary" : "default"}>
                          {request.status || "Pending"}
                        </Badge>
                      </TableCell>
                      <TableCell>{request.created_at ? format(new Date(request.created_at), "PPP") : "-"}</TableCell>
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
