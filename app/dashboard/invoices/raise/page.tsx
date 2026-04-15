"use client"

import type React from "react"
import { useState, useEffect, Suspense } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, Plus, Trash2, Loader2, FileText } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RouteGuard } from "@/components/route-guard"

interface LineItem {
  against: string
  jcrNo: string
  chemical: string
  uom: string
  quantity: string
  rate: string
}

interface Estimate {
  id: string
  estimate_number: string
  jcr_number: string
  client_name: string
  client_email: string
  client_phone: string
  discount_percentage: number
  commission_rate: number
  total_amount: number
  status: string
  created_at: string
  chemicals_used: any[]
  location_name: string
  created_by_name: string
  invoice_generated: boolean
  invoice_id: string | null
}

function RaiseInvoicePageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const estimateId = searchParams.get("estimateId")
  const { toast } = useToast()

  const [availableEstimates, setAvailableEstimates] = useState<Estimate[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedEstimate, setSelectedEstimate] = useState<Estimate | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [entriesPerPage, setEntriesPerPage] = useState("10")
  const [activeTab, setActiveTab] = useState("all")

  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split("T")[0])
  const [termsOfPayment, setTermsOfPayment] = useState("")
  const [customerNumber, setCustomerNumber] = useState("")
  const [comments, setComments] = useState("")

  // Editable client information
  const [editableClientName, setEditableClientName] = useState("")
  const [editableClientEmail, setEditableClientEmail] = useState("")
  const [editableClientPhone, setEditableClientPhone] = useState("")

  const [lineItems, setLineItems] = useState<LineItem[]>([])

  // Fetch live estimates from API
  useEffect(() => {
    const fetchEstimates = async () => {
      try {
        setLoading(true)
        const response = await fetch("/api/pest-control-estimates")
        const result = await response.json()

        if (result.success) {
          setAvailableEstimates(result.data || [])

          // If estimateId is provided, select that estimate
          if (estimateId) {
            const estimate = result.data.find((e: Estimate) => e.id === estimateId)
            if (estimate) {
              handleEstimateSelection(estimate)
            }
          }
        } else {
          toast({
            title: "Error",
            description: "Failed to fetch estimates",
            variant: "destructive",
          })
        }
      } catch (error) {
        console.error("Error fetching estimates:", error)
        toast({
          title: "Error",
          description: "Failed to fetch estimates",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    fetchEstimates()
  }, [estimateId, toast])

  // Handler to populate all data from selected estimate
  const handleEstimateSelection = (estimate: Estimate) => {
    console.log("[v0] ========== ESTIMATE SELECTION ==========")
    console.log("[v0] Selected estimate:", estimate)
    console.log("[v0] Client Name:", estimate.client_name)
    console.log("[v0] Client Email:", estimate.client_email)
    console.log("[v0] Client Phone:", estimate.client_phone)
    console.log("[v0] Chemicals used:", estimate.chemicals_used)
    console.log("[v0] Chemicals used type:", typeof estimate.chemicals_used)
    console.log("[v0] Chemicals used is array:", Array.isArray(estimate.chemicals_used))

    setSelectedEstimate(estimate)

    // Initialize editable client fields
    setEditableClientName(estimate.client_name || "")
    setEditableClientEmail(estimate.client_email || "")
    setEditableClientPhone(estimate.client_phone || "")

    // Auto-populate line items from estimate's chemicals_used
    if (estimate.chemicals_used && Array.isArray(estimate.chemicals_used) && estimate.chemicals_used.length > 0) {
      const populatedItems = estimate.chemicals_used.map((item: any, index: number) => {
        console.log(`[v0] Processing chemical item ${index + 1}:`, item)

        // Handle multiple possible field names from estimate
        const lineItem = {
          against: item.against || item.service_name || item.service || "",
          jcrNo: estimate.jcr_number || "",
          chemical: item.chemical_name || item.chemical || item.name || "",
          uom: item.unit || item.uom || item.unit_of_measure || "Liter",
          quantity: item.quantity?.toString() || item.qty?.toString() || "1",
          rate:
            item.rate?.toString() ||
            item.unit_cost?.toString() ||
            item.price?.toString() ||
            item.unit_price?.toString() ||
            "0",
        }

        console.log(`[v0] Mapped to line item ${index + 1}:`, lineItem)
        return lineItem
      })

      console.log("[v0] Total auto-populated line items:", populatedItems.length)
      console.log("[v0] All populated items:", populatedItems)
      setLineItems(populatedItems)

      toast({
        title: "Estimate Loaded Successfully",
        description: `${populatedItems.length} line item(s) auto-populated from estimate`,
      })
    } else {
      // If no chemicals_used, add one empty row
      console.log("[v0] ⚠️ WARNING: No chemicals found in estimate, adding empty row")
      console.log("[v0] Estimate chemicals_used value:", estimate.chemicals_used)

      setLineItems([
        {
          against: "",
          jcrNo: estimate.jcr_number || "",
          chemical: "",
          uom: "",
          quantity: "",
          rate: "",
        },
      ])

      toast({
        title: "No Line Items Found",
        description: "Estimate has no chemicals/services. Please add items manually.",
        variant: "destructive",
      })
    }
    console.log("[v0] ==========================================")
  }

  const addLineItem = () => {
    setLineItems([
      ...lineItems,
      {
        against: "",
        jcrNo: "",
        chemical: "",
        uom: "",
        quantity: "",
        rate: "",
      },
    ])
  }

  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index))
  }

  const updateLineItem = (index: number, field: keyof LineItem, value: string) => {
    const updated = [...lineItems]
    updated[index][field] = value
    setLineItems(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedEstimate) {
      toast({
        title: "Error",
        description: "No estimate selected",
        variant: "destructive",
      })
      return
    }

    // Check if invoice already generated and warn user
    if (selectedEstimate.invoice_generated) {
      const confirmRegenerate = window.confirm(
        `⚠️ WARNING: An invoice has already been generated for this estimate.\n\n` +
          `Estimate: ${selectedEstimate.estimate_number}\n` +
          `Client: ${selectedEstimate.client_name}\n` +
          `Previous Invoice ID: ${selectedEstimate.invoice_id || "Unknown"}\n\n` +
          `Generating another invoice will create a DUPLICATE.\n\n` +
          `Are you sure you want to proceed?`,
      )

      if (!confirmRegenerate) {
        toast({
          title: "Invoice Generation Cancelled",
          description: "No duplicate invoice was created",
        })
        return
      }

      // Log warning to console for audit trail
      console.warn("🚨 DUPLICATE INVOICE GENERATION:", {
        estimate_id: selectedEstimate.id,
        estimate_number: selectedEstimate.estimate_number,
        previous_invoice_id: selectedEstimate.invoice_id,
        client: selectedEstimate.client_name,
        timestamp: new Date().toISOString(),
      })
    }

    // Validate required client information
    if (!editableClientName.trim()) {
      toast({
        title: "Validation Error",
        description: "Client name is required",
        variant: "destructive",
      })
      return
    }

    try {
      // Create invoice via API with editable client information
      const response = await fetch("/api/invoices", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          estimate_id: selectedEstimate.id,
          estimate_number: selectedEstimate.estimate_number,
          invoice_date: invoiceDate,
          terms_of_payment: termsOfPayment,
          customer_number: customerNumber,
          comments: comments,
          line_items: lineItems,
          client_name: editableClientName, // Use editable field
          client_email: editableClientEmail, // Use editable field
          client_phone: editableClientPhone, // Use editable field
          discount_percentage: selectedEstimate.discount_percentage,
          commission_rate: selectedEstimate.commission_rate,
          total_amount: selectedEstimate.total_amount,
          status: "sent", // Set status to "sent" when raising invoice
        }),
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Invoice Raised Successfully",
          description: `Invoice for ${editableClientName} has been created`,
        })
        router.push("/dashboard/invoices/all")
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to create invoice",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error creating invoice:", error)
      toast({
        title: "Error",
        description: "Failed to create invoice",
        variant: "destructive",
      })
    }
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

  if (!selectedEstimate) {
    const filteredEstimates = availableEstimates.filter((estimate) => {
      const matchesSearch =
        estimate.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        estimate.estimate_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        estimate.jcr_number?.toLowerCase().includes(searchTerm.toLowerCase())

      if (activeTab === "pending") {
        return matchesSearch && estimate.status === "approved" && estimate.jcr_number
      }
      return matchesSearch
    })

    const pendingCount = availableEstimates.filter((e) => e.status === "approved" && e.jcr_number).length
    const allCount = availableEstimates.length

    return (
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Raise Invoice</h1>
            <p className="text-muted-foreground mt-1">
              Select an approved estimate with JCR number to generate an invoice
            </p>
          </div>
        </div>

        {/* Tabs for Pending and All Estimates */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="pending" className="relative">
              Pending Estimates
              {pendingCount > 0 && (
                <span className="ml-2 bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full">{pendingCount}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="all">
              All Estimates
              <span className="ml-2 bg-blue-500 text-white text-xs px-2 py-0.5 rounded-full">{allCount}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Pending Estimates Ready for Invoice</CardTitle>
                <CardDescription>Approved estimates with JCR numbers awaiting invoice generation</CardDescription>
              </CardHeader>
              <CardContent>
                <EstimateTable
                  estimates={filteredEstimates}
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  entriesPerPage={entriesPerPage}
                  setEntriesPerPage={setEntriesPerPage}
                  onSelectEstimate={handleEstimateSelection}
                  isPending={true}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="all" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>All Estimates</CardTitle>
                <CardDescription>View all estimates from the marketing department</CardDescription>
              </CardHeader>
              <CardContent>
                <EstimateTable
                  estimates={filteredEstimates}
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  entriesPerPage={entriesPerPage}
                  setEntriesPerPage={setEntriesPerPage}
                  onSelectEstimate={handleEstimateSelection}
                  isPending={false}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" onClick={() => setSelectedEstimate(null)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Estimates
        </Button>
        <div>
          <h1 className="text-xl font-normal text-gray-600">
            Add JCR Data For Payment request with ID: [ {selectedEstimate.estimate_number}] For{" "}
            {selectedEstimate.client_name}
          </h1>
        </div>
      </div>

      {/* Warning Banner for Already Generated Invoices */}
      {selectedEstimate.invoice_generated && (
        <div className="bg-orange-50 border-2 border-orange-300 rounded-lg p-4 flex items-start gap-3">
          <svg className="h-6 w-6 text-orange-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          <div className="flex-1">
            <h3 className="font-semibold text-orange-900 mb-1 flex items-center gap-2">
              <FileText className="h-4 w-4" />
              ⚠️ Invoice Already Generated
            </h3>
            <p className="text-sm text-orange-800 mb-2">
              An invoice has already been created for this estimate. Generating another invoice will create a duplicate.
            </p>
            {selectedEstimate.invoice_id && (
              <p className="text-xs font-mono bg-orange-100 text-orange-900 px-2 py-1 rounded inline-block">
                Previous Invoice ID: {selectedEstimate.invoice_id}
              </p>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <Card>
          <CardContent className="p-6 space-y-6">
            {/* Client Information Section - Editable by Accounts */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200">
              <h3 className="text-sm font-semibold text-blue-900 mb-3 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                CLIENT INFORMATION (Editable)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="clientName" className="text-xs text-blue-700 font-medium">
                    Client Name *
                  </Label>
                  <Input
                    id="clientName"
                    value={editableClientName}
                    onChange={(e) => setEditableClientName(e.target.value)}
                    placeholder="Enter client name"
                    className="mt-1 bg-white"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="clientEmail" className="text-xs text-blue-700 font-medium">
                    Email Address
                  </Label>
                  <Input
                    id="clientEmail"
                    type="email"
                    value={editableClientEmail}
                    onChange={(e) => setEditableClientEmail(e.target.value)}
                    placeholder="client@example.com"
                    className="mt-1 bg-white"
                  />
                </div>
                <div>
                  <Label htmlFor="clientPhone" className="text-xs text-blue-700 font-medium">
                    Phone Number
                  </Label>
                  <Input
                    id="clientPhone"
                    value={editableClientPhone}
                    onChange={(e) => setEditableClientPhone(e.target.value)}
                    placeholder="+233 XX XXX XXXX"
                    className="mt-1 bg-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3 pt-3 border-t border-blue-200">
                <div>
                  <Label className="text-xs text-blue-700 font-medium">Estimate Number</Label>
                  <p className="text-sm font-mono font-semibold text-gray-900 mt-1 bg-gray-100 px-3 py-2 rounded">
                    {selectedEstimate.estimate_number}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-blue-700 font-medium">JCR Number</Label>
                  <p className="text-sm font-mono font-semibold text-gray-900 mt-1 bg-gray-100 px-3 py-2 rounded">
                    {selectedEstimate.jcr_number || "Not assigned"}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-blue-700 font-medium">Location</Label>
                  <p className="text-sm text-gray-900 mt-1 bg-gray-100 px-3 py-2 rounded">
                    {selectedEstimate.location_name || "N/A"}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm text-gray-600">PERCENTAGE OF DISCOUNT APPLIED BY MARKETING</Label>
                <Input
                  value={selectedEstimate.discount_percentage === 0 ? "NO" : `${selectedEstimate.discount_percentage}%`}
                  disabled
                  className="bg-gray-100 text-gray-600"
                />
              </div>
              <div>
                <Label className="text-sm text-gray-600">PERCENTAGE OF COMMISSION APPLIED BY MARKETING?</Label>
                <Input value={`${selectedEstimate.commission_rate}%`} disabled className="bg-gray-100 text-gray-600" />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-medium">Service Items</Label>
                <Button type="button" onClick={addLineItem} size="sm" variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Row
                </Button>
              </div>

              <div className="overflow-x-auto border rounded">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b">
                      <th className="border-r p-2 text-left font-semibold text-gray-700">Against</th>
                      <th className="border-r p-2 text-left font-semibold text-gray-700">JCR No</th>
                      <th className="border-r p-2 text-left font-semibold text-gray-700">CHEMICAL</th>
                      <th className="border-r p-2 text-left font-semibold text-gray-700">UOM</th>
                      <th className="border-r p-2 text-left font-semibold text-gray-700">QUANTITY</th>
                      <th className="border-r p-2 text-left font-semibold text-gray-700">RATES</th>
                      <th className="p-2 text-center font-semibold text-gray-700">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lineItems.map((item, index) => {
                      const chemicalsUsedLength = selectedEstimate.chemicals_used?.length || 0
                      const isMarketingRow = index < chemicalsUsedLength
                      return (
                        <tr key={index} className={`border-b ${isMarketingRow ? "bg-gray-50" : ""}`}>
                          <td className="border-r p-1">
                            <Input
                              value={item.against}
                              onChange={(e) => updateLineItem(index, "against", e.target.value)}
                              disabled={isMarketingRow}
                              className={`border-0 rounded-none h-9 text-sm ${isMarketingRow ? "bg-gray-100 text-gray-600 cursor-not-allowed" : ""}`}
                              placeholder="Enter AGAINST What"
                            />
                          </td>
                          <td className="border-r p-1">
                            <Input
                              value={item.jcrNo}
                              onChange={(e) => updateLineItem(index, "jcrNo", e.target.value)}
                              disabled={isMarketingRow}
                              className={`border-0 rounded-none h-9 text-sm ${isMarketingRow ? "bg-gray-100 text-gray-600 cursor-not-allowed" : ""}`}
                              placeholder="Enter jcr numb"
                            />
                          </td>
                          <td className="border-r p-1">
                            <Input
                              value={item.chemical}
                              onChange={(e) => updateLineItem(index, "chemical", e.target.value)}
                              disabled={isMarketingRow}
                              className={`border-0 rounded-none h-9 text-sm ${isMarketingRow ? "bg-gray-100 text-gray-600 cursor-not-allowed" : ""}`}
                              placeholder="Enter Chemical"
                            />
                          </td>
                          <td className="border-r p-1">
                            <Input
                              value={item.uom}
                              onChange={(e) => updateLineItem(index, "uom", e.target.value)}
                              disabled={isMarketingRow}
                              className={`border-0 rounded-none h-9 text-sm ${isMarketingRow ? "bg-gray-100 text-gray-600 cursor-not-allowed" : ""}`}
                              placeholder="Enter Unit Of M"
                            />
                          </td>
                          <td className="border-r p-1">
                            <Input
                              value={item.quantity}
                              onChange={(e) => updateLineItem(index, "quantity", e.target.value)}
                              disabled={isMarketingRow}
                              className={`border-0 rounded-none h-9 text-sm ${isMarketingRow ? "bg-gray-100 text-gray-600 cursor-not-allowed" : ""}`}
                              placeholder="Enter Quantity"
                            />
                          </td>
                          <td className="border-r p-1">
                            <Input
                              value={item.rate}
                              onChange={(e) => updateLineItem(index, "rate", e.target.value)}
                              disabled={isMarketingRow}
                              className={`border-0 rounded-none h-9 text-sm ${isMarketingRow ? "bg-gray-100 text-gray-600 cursor-not-allowed" : ""}`}
                              placeholder="Enter Unit Rate"
                            />
                          </td>
                          <td className="p-1 text-center">
                            {!isMarketingRow ? (
                              <Button type="button" variant="ghost" size="sm" onClick={() => removeLineItem(index)}>
                                <Trash2 className="h-4 w-4 text-red-600" />
                              </Button>
                            ) : (
                              <span className="text-xs text-gray-500 italic">Marketing Item</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm">Invoice Date</Label>
                <Input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} required />
              </div>
              <div>
                <Label className="text-sm">Terms Of Payment</Label>
                <Input
                  value={termsOfPayment}
                  onChange={(e) => setTermsOfPayment(e.target.value)}
                  placeholder="Enter terms of payment"
                  required
                />
              </div>
            </div>

            <div>
              <Label className="text-sm">Customer Number</Label>
              <Input
                value={customerNumber}
                onChange={(e) => setCustomerNumber(e.target.value)}
                placeholder="Enter customers number"
              />
            </div>

            <div>
              <Label className="text-sm">Comments</Label>
              <Textarea
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Enter your comments here"
                rows={3}
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                className={
                  selectedEstimate.invoice_generated
                    ? "bg-orange-600 hover:bg-orange-700 text-white px-8"
                    : "bg-purple-600 hover:bg-purple-700 text-white px-8"
                }
              >
                {selectedEstimate.invoice_generated
                  ? "⚠️ Re-Generate Invoice (Duplicate Warning)"
                  : `Raise Invoice for ${selectedEstimate.estimate_number}`}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}

// Helper component for estimate table
interface EstimateTableProps {
  estimates: Estimate[]
  searchTerm: string
  setSearchTerm: (term: string) => void
  entriesPerPage: string
  setEntriesPerPage: (entries: string) => void
  onSelectEstimate: (estimate: Estimate) => void
  isPending: boolean
}

function EstimateTable({
  estimates,
  searchTerm,
  setSearchTerm,
  entriesPerPage,
  setEntriesPerPage,
  onSelectEstimate,
  isPending,
}: EstimateTableProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Show</span>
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
          <span className="text-sm text-muted-foreground">entries</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Search:</span>
          <Input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-64"
            placeholder="Search by client, estimate, or JCR..."
          />
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-semibold">S/N</TableHead>
              <TableHead className="font-semibold">JCR No.</TableHead>
              <TableHead className="font-semibold">Estimate ID</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
              <TableHead className="font-semibold">Discount</TableHead>
              <TableHead className="font-semibold">Commission</TableHead>
              <TableHead className="font-semibold">Client</TableHead>
              <TableHead className="font-semibold">Amount & Date</TableHead>
              <TableHead className="font-semibold">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {estimates.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-12">
                  <div className="flex flex-col items-center justify-center text-muted-foreground">
                    <FileText className="h-12 w-12 mb-3 opacity-50" />
                    <p className="font-medium">{isPending ? "No pending estimates found" : "No estimates available"}</p>
                    <p className="text-sm">
                      {isPending
                        ? "Approved estimates with JCR numbers will appear here"
                        : "Try adjusting your search filters"}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              estimates.map((estimate, index) => (
                <TableRow key={estimate.id} className="hover:bg-muted/50">
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>
                    <span className="font-mono text-sm">
                      {estimate.jcr_number || <span className="text-red-500">NO JCR</span>}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-sm">{estimate.estimate_number}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium w-fit ${
                          estimate.status === "approved"
                            ? "bg-green-100 text-green-700"
                            : estimate.status === "pending"
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {estimate.status}
                      </span>
                      {estimate.invoice_generated && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 w-fit">
                          Invoice Raised
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {estimate.discount_percentage === 0 ? (
                      <span className="text-muted-foreground">NO</span>
                    ) : (
                      <span className="font-medium">{estimate.discount_percentage}%</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{estimate.commission_rate}%</span>
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium">{estimate.client_name}</p>
                      <p className="text-xs text-muted-foreground">{estimate.location_name}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-semibold text-green-700">
                        GHS{" "}
                        {estimate.total_amount.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(estimate.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    {estimate.invoice_generated ? (
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-medium text-green-700 flex items-center gap-1">
                          <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                              clipRule="evenodd"
                            />
                          </svg>
                          Invoice Generated
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onSelectEstimate(estimate)}
                          className="text-orange-600 hover:text-orange-700 hover:bg-orange-50 border-orange-300"
                        >
                          View/Re-generate
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant={estimate.jcr_number ? "default" : "outline"}
                        size="sm"
                        onClick={() => onSelectEstimate(estimate)}
                        disabled={!estimate.jcr_number}
                        className={
                          estimate.jcr_number ? "bg-purple-600 hover:bg-purple-700" : "opacity-50 cursor-not-allowed"
                        }
                      >
                        {estimate.jcr_number ? "Raise Invoice" : "No JCR"}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <div>
          Showing 1 to {Math.min(Number.parseInt(entriesPerPage), estimates.length)} of {estimates.length} entries
        </div>
      </div>
    </div>
  )
}

export default function RaiseInvoicePage() {
  return (
    <RouteGuard
      requiredRoles={["accounts", "accounts-head-office", "regional-accounts", "director", "admin"]}
      redirectOnUnauthorized={true}
    >
      <Suspense
        fallback={
          <div className="flex items-center justify-center min-h-screen">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900" />
          </div>
        }
      >
        <RaiseInvoicePageContent />
      </Suspense>
    </RouteGuard>
  )
}
