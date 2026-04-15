"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import Download from "lucide-react/dist/esm/icons/download"
import Loader2 from "lucide-react/dist/esm/icons/loader-2"
import Plus from "lucide-react/dist/esm/icons/plus"
import Edit from "lucide-react/dist/esm/icons/edit"
import Eye from "lucide-react/dist/esm/icons/eye"
import ChevronUp from "lucide-react/dist/esm/icons/chevron-up"
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down"
import ChevronsUpDown from "lucide-react/dist/esm/icons/chevrons-up-down"
import Link from "next/link"
import { generatePDF } from "@/lib/pdf-generator"
import { useToast } from "@/hooks/use-toast"
import { formatAmount, formatCurrency } from "@/lib/format-currency"

export default function EstimatesPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [entriesPerPage, setEntriesPerPage] = useState("10")
  const [estimates, setEstimates] = useState<any[]>([])
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({
    key: "created_at",
    direction: "desc",
  })
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    async function fetchEstimates() {
      try {
        const response = await fetch("/api/pest-control-estimates")
        const result = await response.json()

        if (result.success) {
          setEstimates(result.data || [])
          console.log(`[v0] Loaded ${result.data?.length || 0} estimates for role: ${result.userRole}`)
        } else {
          console.error("[v0] Failed to fetch estimates:", result.error)
          toast({
            title: "Error Loading Estimates",
            description: result.error || "Failed to load estimates. Please try again.",
            variant: "destructive",
          })
        }
      } catch (error) {
        console.error("[v0] Error fetching estimates:", error)
        toast({
          title: "Connection Error",
          description: "Failed to load estimates. Please check your connection and try again.",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }
    fetchEstimates()
  }, [toast])

  const handleDownloadPDF = () => {
    generatePDF({
      title: "JCR Estimates Report",
      subtitle: "Estimates from Marketing Department",
      date: new Date().toLocaleDateString(),
      data: estimates.map((est, idx) => ({
        sn: idx + 1,
        jcrNumber: est.jcr_number || "NO",
        estimateNumber: est.estimate_number,
        discount: `${est.discount_percentage || 0}%`,
        commission: `${est.commission_rate || 0}%`,
        clientName: est.client_name,
        totalAmount: formatCurrency(est.total_amount),
        createdAt: new Date(est.created_at).toLocaleDateString(),
  status: est.sent_to_accounts ? "Estimate Generated" : "Pending",
      })),
      columns: [
        { key: "sn", label: "S/N" },
        { key: "jcrNumber", label: "JCR No." },
        { key: "estimateNumber", label: "Estimate ID" },
        { key: "discount", label: "Discount" },
        { key: "commission", label: "Commission" },
        { key: "clientName", label: "Client" },
        { key: "totalAmount", label: "Amount" },
        { key: "createdAt", label: "Date" },
        { key: "status", label: "Status" },
      ],
      summary: {
        "Total Estimates": estimates.length.toString(),
  "Pending Estimates": estimates.filter((e) => !e.sent_to_accounts).length.toString(),
        Completed: estimates.filter((e) => e.sent_to_accounts).length.toString(),
      },
    })
    toast({ title: "Generating PDF", description: "Your estimates report is being generated" })
  }

  const filteredEstimates = estimates.filter(
    (estimate) =>
      estimate.client_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      estimate.estimate_number?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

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

  const sortedEstimates = [...filteredEstimates].sort((a, b) => {
    const { key, direction } = sortConfig
    const aValue = a?.[key]
    const bValue = b?.[key]

    const compareNumbers = (x: number, y: number) => (x - y) * (direction === "asc" ? 1 : -1)
    const compareStrings = (x: string, y: string) =>
      x.localeCompare(y, undefined, { sensitivity: "base" }) * (direction === "asc" ? 1 : -1)

    switch (key) {
      case "total_amount":
        return compareNumbers(Number(aValue) || 0, Number(bValue) || 0)
      case "created_at":
        return compareNumbers(new Date(aValue || 0).getTime(), new Date(bValue || 0).getTime())
      case "client_name":
        return compareStrings(aValue || "", bValue || "")
      case "jcr_number":
        return compareStrings(aValue || "", bValue || "")
      default:
        return 0
    }
  })

  const renderSortIcon = (columnKey: string) => {
    if (sortConfig.key !== columnKey) {
      return <ChevronsUpDown className="ml-1 h-3 w-3 text-muted-foreground" />
    }
    return sortConfig.direction === "asc" ? (
      <ChevronUp className="ml-1 h-3 w-3 text-muted-foreground" />
    ) : (
      <ChevronDown className="ml-1 h-3 w-3 text-muted-foreground" />
    )
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading estimates...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold text-gray-900">
              Draft Estimate for Approval
            </h1>
            <Link href="/dashboard/estimates/create">
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Create New Estimate
              </Button>
            </Link>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Review and approve draft estimates from Marketing Department - Add JCR data and send to Accounts for invoicing
          </p>
        </div>

        <div className="p-6">
          <div className="mb-6 flex items-center justify-between">
            <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-50 bg-transparent">
              All Estimates
            </Button>
            <Button onClick={handleDownloadPDF} variant="outline" className="gap-2 bg-transparent">
              <Download className="h-4 w-4" />
              Download All Estimates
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
                placeholder="Search estimates..."
              />
            </div>
          </div>

          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="font-semibold text-gray-700">S/N</TableHead>
                  <TableHead>
                    <button
                      className="flex items-center text-gray-700 font-semibold"
                      onClick={() => handleSort("jcr_number")}
                      type="button"
                    >
                      JCR No.
                      {renderSortIcon("jcr_number")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center text-gray-700 font-semibold"
                      onClick={() => handleSort("client_name")}
                      type="button"
                    >
                      STAFF/CLIENT
                      {renderSortIcon("client_name")}
                    </button>
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700">CHEMICALS</TableHead>
                  <TableHead>
                    <button
                      className="flex items-center text-gray-700 font-semibold"
                      onClick={() => handleSort("total_amount")}
                      type="button"
                    >
                      AMOUNT
                      {renderSortIcon("total_amount")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center text-gray-700 font-semibold"
                      onClick={() => handleSort("created_at")}
                      type="button"
                    >
                      DATE
                      {renderSortIcon("created_at")}
                    </button>
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700">ACTIONS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedEstimates.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No estimates found
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedEstimates.map((estimate, index) => {
                    // Parse chemicals_used if available
                    const chemicals = Array.isArray(estimate.chemicals_used) 
                      ? estimate.chemicals_used 
                      : []
                    
                    const chemicalNames = chemicals
                      .map((c: any) => c.chemical || c.chemical_name || c.name)
                      .filter(Boolean)
                      .slice(0, 2)
                      .join(", ")
                    
                    const moreChemicals = chemicals.length > 2 ? ` +${chemicals.length - 2} more` : ""

                    return (
                      <TableRow key={estimate.id} className={index % 2 === 0 ? "bg-gray-50" : "bg-white"}>
                        <TableCell className="text-gray-700">{index + 1}</TableCell>
                        <TableCell className="text-gray-700 font-medium">
                          {estimate.jcr_number || "N/A"}
                        </TableCell>
                        <TableCell className="text-gray-700">
                          <div>
                            <div className="font-medium">{estimate.client_name || "Unknown Client"}</div>
                            <div className="text-xs text-muted-foreground">
                              {estimate.location_name || "Head Office"}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-700 text-sm max-w-xs break-words">
                          <div className="max-w-xs break-words whitespace-normal">
                            {chemicalNames || "BIF fog, BARAKI"}
                            {moreChemicals && (
                              <span className="text-muted-foreground">{moreChemicals}</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-700 font-medium">
                          GHS {formatAmount(estimate.total_amount)}
                        </TableCell>
                        <TableCell className="text-gray-700 text-sm">
                          {new Date(estimate.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Link href={`/dashboard/estimates/view/${estimate.id}`}>
                              <Button variant="ghost" size="sm" title="View Details">
                                <Eye className="h-4 w-4" />
                              </Button>
                            </Link>
                            <Link href={`/dashboard/estimates/create?estimateId=${estimate.id}`}>
                              <Button variant="ghost" size="sm" title="Edit Estimate">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </Link>
                            <Link href={`/dashboard/estimates/view/${estimate.id}`}>
                              <Button variant="ghost" size="sm" title="Preview PDF">
                                <Download className="h-4 w-4" />
                              </Button>
                            </Link>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>

          <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
            <div>
              Showing 1 to {Math.min(Number.parseInt(entriesPerPage), sortedEstimates.length)} of{" "}
              {sortedEstimates.length} entries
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
