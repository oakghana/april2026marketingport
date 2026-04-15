"use client"

import { Suspense } from "react"
import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, Plus, Trash2, Save, Send, Loader2, AlertTriangle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"

interface ChemicalItem {
  id?: string
  chemical_id: string
  chemical_name: string
  quantity: number
  unit: string
  unit_cost: number
  total_cost: number
  against: string
}

interface PestRequest {
  id: string
  service_type: string
  client_name: string
  client_email: string
  client_phone: string
  location_id: string
  location_name: string
  services?: Array<{
    id: string
    pest_service_types?: { service_name: string }
    custom_service_name?: string
    quantity: number
    notes?: string
  }>
  ho_marketing_requires_approval?: boolean
  ho_marketing_approval_status?: string
}

function CreateEstimateContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pestRequestId = searchParams.get("pestRequestId")
  const estimateId = searchParams.get("estimateId")
  const { toast } = useToast()
  const { user } = useAuth()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [pestRequest, setPestRequest] = useState<PestRequest | null>(null)
  const [chemicals, setChemicals] = useState<any[]>([])

  // Estimate fields
  const [jcrNumber, setJcrNumber] = useState("")
  const [discountPercentage, setDiscountPercentage] = useState(0)
  const [commissionRate, setCommissionRate] = useState(0)
  const [notes, setNotes] = useState("")
  const [chemicalItems, setChemicalItems] = useState<ChemicalItem[]>([])

  // Client information fields (editable)
  const [clientName, setClientName] = useState("")
  const [clientEmail, setClientEmail] = useState("")
  const [clientPhone, setClientPhone] = useState("")
  const [locationName, setLocationName] = useState("")
  const [serviceType, setServiceType] = useState("")
  const [requestNumber, setRequestNumber] = useState("")

  // Load pest request and chemicals
  useEffect(() => {
    async function loadData() {
      try {
        // Load chemicals list
        const chemResponse = await fetch("/api/chemicals")
        const chemResult = await chemResponse.json()
        if (chemResult.success) {
          setChemicals(chemResult.data || [])
        }

        // Load pest request if creating from pest request
        if (pestRequestId) {
          const reqResponse = await fetch(`/api/pest-requests/${pestRequestId}`)
          const reqResult = await reqResponse.json()
          if (reqResult.success) {
            setPestRequest(reqResult.data)
            // Populate client information fields
            setClientName(reqResult.data.client_name || "")
            setClientEmail(reqResult.data.client_email || "")
            setClientPhone(reqResult.data.client_phone || "")
            setLocationName(reqResult.data.location_name || "")
            setServiceType(reqResult.data.service_type || "")
            setRequestNumber(reqResult.data.id || "")
          }
        }

        // Load existing estimate if editing
        if (estimateId) {
          const estResponse = await fetch(`/api/pest-control-estimates/${estimateId}`)
          const estResult = await estResponse.json()
          if (estResult.success) {
            const estimate = estResult.data
            setJcrNumber(estimate.jcr_number || "")
            setDiscountPercentage(estimate.discount_percentage || 0)
            setCommissionRate(estimate.commission_rate || 0)
            setNotes(estimate.notes || "")
            setChemicalItems(estimate.chemicals_used || [])
            // Populate client information from estimate's pest request
            setClientName(estimate.client_name || "")
            setClientEmail(estimate.client_email || "")
            setClientPhone(estimate.client_phone || "")
            setLocationName(estimate.location_name || "")
            setServiceType(estimate.service_type || "")
            setRequestNumber(estimate.request_number || "")
          }
        }
      } catch (error) {
        console.error("Error loading data:", error)
        toast({
          title: "Error",
          description: "Failed to load data",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [pestRequestId, estimateId, toast])

  useEffect(() => {
    if (!pestRequestId || estimateId) {
      return
    }

    const services = pestRequest?.services
    if (!services || services.length === 0) {
      return
    }

    if (chemicalItems.length > 0 || chemicals.length === 0) {
      return
    }

    const autoChemicalItems: ChemicalItem[] = services.map((service: any) => {
      const serviceLabel = service?.pest_service_types?.service_name || service?.custom_service_name || "Service"
      const normalizedLabel = serviceLabel?.toString().trim() || "Service"

      const matchingChemical = chemicals.find((chem) => {
        const chemicalName = chem?.name || ""
        if (!chemicalName) return false

        const chemLower = chemicalName.toLowerCase()
        const serviceLower = normalizedLabel.toLowerCase()
        return chemLower.includes(serviceLower) || serviceLower.includes(chemLower)
      })

      if (matchingChemical) {
        const quantity = service?.quantity || 1
        const rate = matchingChemical.rate_per_unit || matchingChemical.rate || 0
        return {
          chemical_id: matchingChemical.id,
          chemical_name: matchingChemical.name,
          quantity,
          unit: matchingChemical.unit_of_measure || "litres",
          unit_cost: rate,
          total_cost: quantity * rate,
          against: normalizedLabel,
        }
      }

      return {
        chemical_id: "",
        chemical_name: normalizedLabel,
        quantity: service?.quantity || 1,
        unit: "litres",
        unit_cost: 0,
        total_cost: 0,
        against: normalizedLabel,
      }
    })

    setChemicalItems(autoChemicalItems)

    const matchedCount = autoChemicalItems.filter((item) => item.chemical_id).length
    const unmatchedCount = autoChemicalItems.length - matchedCount

    toast({
      title: "Line Items Auto-Populated",
      description:
        matchedCount > 0
          ? `${matchedCount} chemical(s) auto-matched${unmatchedCount > 0 ? `, ${unmatchedCount} need manual review.` : "."}`
          : `${autoChemicalItems.length} line items added - please select chemicals manually`,
    })
  }, [pestRequestId, estimateId, pestRequest, chemicalItems.length, chemicals, toast])

  const addChemicalItem = () => {
    setChemicalItems([
      ...chemicalItems,
      {
        chemical_id: "",
        chemical_name: "",
        quantity: 1,
        unit: "litres",
        unit_cost: 0,
        total_cost: 0,
        against: "",
      },
    ])
  }

  const removeChemicalItem = (index: number) => {
    setChemicalItems(chemicalItems.filter((_, i) => i !== index))
  }

  const updateChemicalItem = (index: number, field: keyof ChemicalItem, value: any) => {
    const updated = [...chemicalItems]
    updated[index] = { ...updated[index], [field]: value }

    // Auto-populate chemical details when chemical is selected
    if (field === "chemical_id") {
      const chemical = chemicals.find((c) => c.id === value)
      if (chemical) {
        updated[index].chemical_name = chemical.name
        updated[index].unit = chemical.unit_of_measure || "litres"
        updated[index].unit_cost = chemical.rate_per_unit || chemical.rate || 0
      }
    }

    // Calculate total cost
    if (field === "quantity" || field === "unit_cost") {
      updated[index].total_cost = updated[index].quantity * updated[index].unit_cost
    }

    setChemicalItems(updated)
  }

  const calculateSubtotal = () => {
    return chemicalItems.reduce((sum, item) => sum + item.total_cost, 0)
  }

  const calculateDiscount = () => {
    return calculateSubtotal() * (discountPercentage / 100)
  }

  const calculateCommission = () => {
    return (calculateSubtotal() - calculateDiscount()) * (commissionRate / 100)
  }

  const calculateTotal = () => {
    return calculateSubtotal() - calculateDiscount() + calculateCommission()
  }

  const requiresApproval = () => {
    return discountPercentage > 11 || commissionRate > 11
  }

  const requiresHoMarketingApproval = () => {
    return pestRequest?.ho_marketing_requires_approval === true
  }

  const isHoMarketingApproved = () => {
    return pestRequest?.ho_marketing_approval_status === "approved"
  }

  const handleSave = async (sendToAccounts = false) => {
    // Validation
    if (!jcrNumber.trim()) {
      toast({
        title: "Validation Error",
        description: "JCR Number is required",
        variant: "destructive",
      })
      return
    }

    // Validate client information
    if (!clientName.trim()) {
      toast({
        title: "Validation Error",
        description: "Client name is required",
        variant: "destructive",
      })
      return
    }

    if (!clientEmail.trim()) {
      toast({
        title: "Validation Error",
        description: "Client email is required",
        variant: "destructive",
      })
      return
    }

    if (!clientPhone.trim()) {
      toast({
        title: "Validation Error",
        description: "Client phone is required",
        variant: "destructive",
      })
      return
    }

    if (chemicalItems.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please add at least one chemical/service item",
        variant: "destructive",
      })
      return
    }

    // Check all items have required fields
    for (let i = 0; i < chemicalItems.length; i++) {
      const item = chemicalItems[i]
      if (!item.chemical_id || !item.quantity || !item.unit_cost) {
        toast({
          title: "Validation Error",
          description: `Item ${i + 1} is incomplete. Please fill all required fields.`,
          variant: "destructive",
        })
        return
      }
    }

    // Check approval logic when sending to accounts
    if (sendToAccounts && requiresApproval()) {
      toast({
        title: "Approval Required",
        description: "Estimates with discount or commission > 11% require approval before sending to accounts.",
        variant: "destructive",
      })
      return
    }

    setSaving(true)
    try {
      // Determine status based on approval requirements
      let status = "draft"

      if (requiresApproval() && !sendToAccounts) {
        status = "pending_approval"
      } else if (sendToAccounts && !requiresApproval()) {
        status = "sent_to_accounts"
      } else if (sendToAccounts) {
        status = "approved_sent_to_accounts"
      }

      const payload = {
        pest_request_id: pestRequestId,
        jcr_number: jcrNumber,
        client_name: clientName,
        client_email: clientEmail,
        client_phone: clientPhone,
        location_name: locationName,
        service_type: serviceType,
        request_number: requestNumber,
        discount_percentage: discountPercentage,
        commission_rate: commissionRate,
        total_cost: calculateTotal(),
        chemicals_used: chemicalItems,
        sent_to_accounts: sendToAccounts,
        status: status,
        requires_approval: requiresApproval(),
      }

      const url = estimateId ? `/api/pest-control-estimates/${estimateId}` : "/api/pest-control-estimates"

      const method = estimateId ? "PATCH" : "POST"

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const result = await response.json()

      if (result.success) {
        let message = "Estimate saved successfully"

        if (requiresApproval() && !sendToAccounts) {
          message = "Estimate saved and sent for approval (discount/commission > 10%)"
        } else if (sendToAccounts && !requiresApproval()) {
          message = "Estimate sent to accounts successfully"
        }

        toast({
          title: "Success",
          description: message,
        })
        router.push("/dashboard/estimates")
      } else {
        // Handle specific approval error responses
        if (result.requires_approval) {
          toast({
            title: "Approval Required",
            description: result.error || "This estimate requires approval before JCR can be added",
            variant: "destructive",
          })
          return
        }
        throw new Error(result.error || "Failed to save estimate")
      }
    } catch (error) {
      console.error("Error saving estimate:", error)
      // Handle fetch errors that might contain approval information
      if (error instanceof Error && error.message.includes("403")) {
        toast({
          title: "Approval Required",
          description: "Cannot add JCR to estimates requiring approval. Please save as draft and await approval.",
          variant: "destructive",
        })
      } else {
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to save estimate",
          variant: "destructive",
        })
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return null
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-semibold">{estimateId ? "Edit Estimate" : "Create Estimate with JCR"}</h1>
            {pestRequest && (
              <p className="text-sm text-muted-foreground">
                For Request: #{pestRequest.id} - {pestRequest.service_type}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6">
        {/* Client Information Card - Editable */}
        <Card>
          <CardHeader>
            <CardTitle>Client & Request Information</CardTitle>
            <p className="text-sm text-muted-foreground">
              {pestRequest ? `Request: ${requestNumber} - ${serviceType}` : "Edit client and request details"}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="clientName">
                  Client Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="clientName"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Enter client name"
                  required
                />
              </div>
              <div>
                <Label htmlFor="clientEmail">
                  Client Email <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="clientEmail"
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="client@example.com"
                  required
                />
              </div>
              <div>
                <Label htmlFor="clientPhone">
                  Client Phone <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="clientPhone"
                  type="tel"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="0XX XXX XXXX"
                  required
                />
              </div>
              <div>
                <Label htmlFor="locationName">
                  Location <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="locationName"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="Location name"
                  required
                />
              </div>
              <div>
                <Label htmlFor="serviceType">Service Type</Label>
                <Input
                  id="serviceType"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  placeholder="e.g., Pest Control, Fumigation"
                />
              </div>
              <div>
                <Label htmlFor="requestNumber">Request Number</Label>
                <Input
                  id="requestNumber"
                  value={requestNumber}
                  onChange={(e) => setRequestNumber(e.target.value)}
                  placeholder="REQ-XXXXX"
                  disabled
                  className="bg-gray-50"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* JCR & Estimate Details */}
        <Card>
          <CardHeader>
            <CardTitle>JCR & Estimate Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="jcrNumber">
                  JCR Number <span className="text-red-500">*</span>
                  {requiresApproval() && (
                    <span className="ml-2 text-xs text-orange-600 font-medium">⚠️ Requires Approval</span>
                  )}
                </Label>
                <Input
                  id="jcrNumber"
                  value={jcrNumber}
                  onChange={(e) => setJcrNumber(e.target.value)}
                  placeholder={requiresApproval() ? "Cannot add JCR until approved" : "Enter JCR Number"}
                  className={requiresApproval() ? "border-orange-300 bg-orange-50" : ""}
                  disabled={requiresApproval()}
                  required
                />
                {requiresApproval() && (
                  <p className="text-xs text-orange-600 mt-1">
                    JCR can only be added after Marketing Head or Regional HOD approval
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="discount">
                  Discount Percentage (%)
                  {discountPercentage > 10 && (
                    <span className="ml-2 text-xs text-orange-600 font-medium">⚠️ Requires Approval</span>
                  )}
                </Label>
                <Input
                  id="discount"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={discountPercentage}
                  onChange={(e) => setDiscountPercentage(Number.parseFloat(e.target.value) || 0)}
                  placeholder="0.0"
                  className={discountPercentage > 10 ? "border-orange-300 focus:border-orange-500" : ""}
                />
                {discountPercentage > 10 && (
                  <p className="text-xs text-orange-600 mt-1">
                    Discounts above 10% require approval before sending to accounts
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="commission">
                  Commission Rate (%)
                  {commissionRate > 10 && (
                    <span className="ml-2 text-xs text-orange-600 font-medium">⚠️ Requires Approval</span>
                  )}
                </Label>
                <Input
                  id="commission"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={commissionRate}
                  onChange={(e) => setCommissionRate(Number.parseFloat(e.target.value) || 0)}
                  placeholder="0.0"
                  className={commissionRate > 10 ? "border-orange-300 focus:border-orange-500" : ""}
                />
                {commissionRate > 10 && (
                  <p className="text-xs text-orange-600 mt-1">
                    Commission rates above 10% require approval before sending to accounts
                  </p>
                )}
              </div>
            </div>

            {requiresApproval() && (
              <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                <div className="flex items-start gap-3">
                  <div className="text-orange-500 mt-0.5">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-medium text-orange-800">Approval Required</h4>
                    <p className="text-sm text-orange-700 mt-1">
                      This estimate requires approval because discount ({discountPercentage}%) or commission (
                      {commissionRate}%) exceeds 5%.
                    </p>
                    <p className="text-xs text-orange-600 mt-2">
                      <strong>Workflow:</strong> Save as Draft → Marketing Head/HOD Approval → Add JCR → Send to
                      Accounts
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="notes">Notes / Additional Information</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Enter any additional notes or special instructions"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Chemical Items */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Chemical / Service Items</CardTitle>
              <Button onClick={addChemicalItem} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Item
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {chemicalItems.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>No items added yet. Click "Add Item" to get started.</p>
              </div>
            ) : (
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Chemical/Service</TableHead>
                      <TableHead>Against</TableHead>
                      <TableHead className="w-24">Quantity</TableHead>
                      <TableHead className="w-24">Unit</TableHead>
                      <TableHead className="w-32">Unit Cost (GHS)</TableHead>
                      <TableHead className="w-32">Total (GHS)</TableHead>
                      <TableHead className="w-16">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {chemicalItems.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Select
                            value={item.chemical_id}
                            onValueChange={(value) => updateChemicalItem(index, "chemical_id", value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select chemical" />
                            </SelectTrigger>
                            <SelectContent>
                              {chemicals.map((chem) => (
                                <SelectItem key={chem.id} value={chem.id}>
                                  {chem.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Input
                            value={item.against}
                            onChange={(e) => updateChemicalItem(index, "against", e.target.value)}
                            placeholder="Against what"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.quantity}
                            onChange={(e) =>
                              updateChemicalItem(index, "quantity", Number.parseFloat(e.target.value) || 0)
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            value={item.unit}
                            onChange={(e) => updateChemicalItem(index, "unit", e.target.value)}
                            placeholder="Unit"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unit_cost}
                            onChange={(e) =>
                              updateChemicalItem(index, "unit_cost", Number.parseFloat(e.target.value) || 0)
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{item.total_cost.toFixed(2)}</div>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeChemicalItem(index)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cost Summary */}
        {chemicalItems.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Cost Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="font-medium">GHS {calculateSubtotal().toFixed(2)}</span>
                </div>
                {discountPercentage > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount ({discountPercentage}%):</span>
                    <span>- GHS {calculateDiscount().toFixed(2)}</span>
                  </div>
                )}
                {commissionRate > 0 && (
                  <div className="flex justify-between text-sm text-blue-600">
                    <span>Commission ({commissionRate}%):</span>
                    <span>+ GHS {calculateCommission().toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold pt-2 border-t">
                  <span>Total Amount:</span>
                  <span>GHS {calculateTotal().toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-4">
          <Button variant="outline" onClick={() => router.back()} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={() => handleSave(false)} disabled={saving} variant="secondary">
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save as Draft
              </>
            )}
          </Button>
          {requiresHoMarketingApproval() && !isHoMarketingApproved() ? (
            <Button onClick={() => handleSave(true)} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send to Marketing Head for Approval
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={() => handleSave(true)}
              disabled={saving || requiresApproval() || (requiresHoMarketingApproval() && !jcrNumber.trim())}
              title={
                requiresApproval()
                  ? "Approval required before sending to accounts"
                  : requiresHoMarketingApproval() && !jcrNumber.trim()
                    ? "JCR required after approval"
                    : ""
              }
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : requiresApproval() ? (
                <>
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  Approval Required
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send to Accounts
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function CreateEstimatePage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
      }
    >
      <CreateEstimateContent />
    </Suspense>
  )
}
