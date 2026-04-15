"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Eye, FileText, AlertCircle, Filter, Plus } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"

interface PendingEstimate {
  id: string
  estimate_number: string
  jcr_number: string
  client_name: string
  client_email: string
  business_name: string
  request_number: string
  total_amount: number
  discount_percentage: number
  commission_percentage: number
  target_accounts_type: string
  location_name: string
  location_type: string
  location_region: string
  created_at: string
  approval_status: string
  net_amount: number
}

interface PendingEstimatesResponse {
  success: boolean
  data: PendingEstimate[]
  summary: {
    total_estimates: number
    total_amount: number
    head_office_estimates: number
    regional_estimates: number
  }
  userRole: string
  userLocation: string
  error?: string
}

export default function PendingEstimatesPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [estimates, setEstimates] = useState<PendingEstimate[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [accountsFilter, setAccountsFilter] = useState("all")
  const [summary, setSummary] = useState<any>(null)
  const [userRole, setUserRole] = useState("")

  useEffect(() => {
    fetchPendingEstimates()
  }, [accountsFilter])

  const fetchPendingEstimates = async () => {
    try {
      setLoading(true)
      const url = accountsFilter !== "all" 
        ? `/api/invoices/pending-estimates?accounts_type=${accountsFilter}`
        : "/api/invoices/pending-estimates"
      
      const response = await fetch(url)
      const result: PendingEstimatesResponse = await response.json()

      if (result.success) {
        setEstimates(result.data)
        setSummary(result.summary)
        setUserRole(result.userRole)
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to load pending estimates",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error fetching pending estimates:", error)
      toast({
        title: "Error", 
        description: "Failed to load pending estimates",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const filteredEstimates = estimates.filter(estimate =>
    estimate.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    estimate.estimate_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    estimate.jcr_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    estimate.business_name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getAccountsTypeBadge = (type: string) => {
    switch (type) {
      case "head-office-accounts":
        return <Badge variant="default" className="bg-blue-100 text-blue-800">Head Office</Badge>
      case "regional-accounts":
        return <Badge variant="secondary" className="bg-green-100 text-green-800">Regional</Badge>
      default:
        return <Badge variant="outline">Unknown</Badge>
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return <Badge variant="default" className="bg-green-100 text-green-800">Approved</Badge>
      case "pending":
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Pending</Badge>
      default:
        return <Badge variant="outline">{status || "Unknown"}</Badge>
    }
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading pending estimates...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link href="/dashboard/invoices">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Invoices
              </Button>
            </Link>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Pending Estimates for Invoice Generation</h1>
          <p className="text-gray-600">
            Estimates with JCR numbers ready for invoice generation
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Estimates</CardTitle>
              <FileText className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{summary.total_estimates}</div>
              <p className="text-xs text-muted-foreground">Ready for invoicing</p>
            </CardContent>
          </Card>
          
          <Card className="border-l-4 border-l-green-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Amount</CardTitle>
              <AlertCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">GHS {summary.total_amount.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Pending invoices</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-indigo-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Head Office</CardTitle>
              <FileText className="h-4 w-4 text-indigo-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-indigo-600">{summary.head_office_estimates}</div>
              <p className="text-xs text-muted-foreground">HO estimates</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-purple-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Regional</CardTitle>
              <FileText className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">{summary.regional_estimates}</div>
              <p className="text-xs text-muted-foreground">Regional estimates</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters and Search */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search by client, estimate number, JCR, or business name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-md"
              />
            </div>
            
            {userRole === "accounts" && (
              <Select value={accountsFilter} onValueChange={setAccountsFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filter by accounts type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Estimates</SelectItem>
                  <SelectItem value="head-office">Head Office Only</SelectItem>
                  <SelectItem value="regional">Regional Only</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Estimates Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Pending Estimates ({filteredEstimates.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Estimate #</TableHead>
                  <TableHead>JCR Number</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Business</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Accounts Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEstimates.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      No pending estimates found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredEstimates.map((estimate) => (
                    <TableRow key={estimate.id}>
                      <TableCell className="font-medium">{estimate.estimate_number}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">
                          {estimate.jcr_number}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{estimate.client_name}</div>
                          <div className="text-sm text-muted-foreground">{estimate.client_email}</div>
                        </div>
                      </TableCell>
                      <TableCell>{estimate.business_name || "-"}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div className="font-medium">{estimate.location_name}</div>
                          <div className="text-muted-foreground">{estimate.location_region}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-right">
                          <div className="font-medium">GHS {estimate.total_amount.toLocaleString()}</div>
                          {(estimate.discount_percentage > 0 || estimate.commission_percentage > 0) && (
                            <div className="text-xs text-muted-foreground">
                              Net: GHS {estimate.net_amount.toLocaleString()}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{getAccountsTypeBadge(estimate.target_accounts_type)}</TableCell>
                      <TableCell>{getStatusBadge(estimate.approval_status)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Link href={`/dashboard/estimates/view/${estimate.id}`}>
                            <Button variant="ghost" size="sm" title="View Details">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={`/dashboard/invoices/raise?estimateId=${estimate.id}`}>
                            <Button variant="default" size="sm">
                              <Plus className="h-4 w-4 mr-1" />
                              Generate Invoice
                            </Button>
                          </Link>
                        </div>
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
