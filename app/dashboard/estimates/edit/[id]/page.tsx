"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ArrowLeft, Save, Loader2, Plus, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"

interface ChemicalItem {
  id: string
  name: string
  quantity: number
  unit: string
  rate: number
  amount: number
}

export default function EstimateEditPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [estimate, setEstimate] = useState<any>(null)
  
  // Form state
  const [jcrNumber, setJcrNumber] = useState("")
  const [discountPercentage, setDiscountPercentage] = useState(0)
  const [commissionPercentage, setCommissionPercentage] = useState(0)
  const [chemicals, setChemicals] = useState<ChemicalItem[]>([])
  const [notes, setNotes] = useState("")
  
  // Client information fields
  const [clientName, setClientName] = useState("")
  const [clientEmail, setClientEmail] = useState("")
  const [clientPhone, setClientPhone] = useState("")

  const estimateId = params?.id as string

  useEffect(() => {
    if (estimateId) {
      fetchEstimate()
    }
  }, [estimateId])

  const fetchEstimate = async () => {
    try {
      const response = await fetch(`/api/pest-control-estimates/${estimateId}`)
      const result = await response.json()

      if (result.success) {
        const data = result.data
        setEstimate(data)
        setJcrNumber(data.jcr_number || "")
        setDiscountPercentage(data.discount_percentage || 0)
        setCommissionPercentage(data.commission_percentage || 0)
        setNotes(data.notes || "")
        
        // Set client information
        setClientName(data.client_name || "")
        setClientEmail(data.client_email || "")
        setClientPhone(data.client_phone || "")
        
        // Parse chemicals from chemicals_used JSONB field
        if (data.chemicals_used && Array.isArray(data.chemicals_used)) {
          setChemicals(data.chemicals_used.map((chem: any, index: number) => ({
            id: chem.id || `chem-${index}`,
            name: chem.name || chem.chemical_name || "",
            quantity: parseFloat(chem.quantity || 0),
            unit: chem.unit || chem.unit_of_measure || "L",
            rate: parseFloat(chem.rate || chem.rate_per_unit || 0),
            amount: parseFloat(chem.amount || chem.total || 0)
          })))
        }
      } else {
        throw new Error(result.error || 'Failed to fetch estimate')
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load estimate"
      })
      router.push('/dashboard/estimates')
    } finally {
      setLoading(false)
    }
  }

  const addChemicalRow = () => {
    setChemicals([...chemicals, {
      id: `new-${Date.now()}`,
      name: "",
      quantity: 0,
      unit: "L",
      rate: 0,
      amount: 0
    }])
  }

  const removeChemical = (id: string) => {
    setChemicals(chemicals.filter(c => c.id !== id))
  }

  const updateChemical = (id: string, field: keyof ChemicalItem, value: any) => {
    setChemicals(chemicals.map(chem => {
      if (chem.id === id) {
        const updated = { ...chem, [field]: value }
        // Recalculate amount if quantity or rate changes
        if (field === 'quantity' || field === 'rate') {
          updated.amount = updated.quantity * updated.rate
        }
        return updated
      }
      return chem
    }))
  }

  const calculateTotals = () => {
    const subtotal = chemicals.reduce((sum, chem) => sum + chem.amount, 0)
    const discountAmount = (subtotal * discountPercentage) / 100
    const commissionAmount = (subtotal * commissionPercentage) / 100
    const total = subtotal - discountAmount + commissionAmount
    
    return { subtotal, discountAmount, commissionAmount, total }
  }

  const handleSave = async () => {
    if (!estimate) return

    // Validation
    if (chemicals.length === 0) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please add at least one chemical/service item"
      })
      return
    }

    const invalidChemicals = chemicals.filter(c => !c.name || c.quantity <= 0 || c.rate <= 0)
    if (invalidChemicals.length > 0) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please ensure all chemical items have valid name, quantity, and rate"
      })
      return
    }

    setSaving(true)
    try {
      const { total } = calculateTotals()
      
      const response = await fetch(`/api/pest-control-estimates/${estimateId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jcr_number: jcrNumber,
          discount_percentage: discountPercentage,
          commission_percentage: commissionPercentage,
          chemicals_used: chemicals.map(c => ({
            id: c.id,
            name: c.name,
            chemical_name: c.name,
            quantity: c.quantity,
            unit: c.unit,
            unit_of_measure: c.unit,
            rate: c.rate,
            rate_per_unit: c.rate,
            amount: c.amount,
            total: c.amount
          })),
          total_amount: total,
          subtotal: chemicals.reduce((sum, chem) => sum + chem.amount, 0),
          discount_amount: (chemicals.reduce((sum, chem) => sum + chem.amount, 0) * discountPercentage) / 100,
          commission_amount: (chemicals.reduce((sum, chem) => sum + chem.amount, 0) * commissionPercentage) / 100
        })
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Success",
          description: "Estimate updated successfully"
        })
        router.push(`/dashboard/estimates/view/${estimateId}`)
      } else {
        throw new Error(result.error || 'Failed to update estimate')
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update estimate"
      })
    } finally {
      setSaving(false)
    }
  }

  const totals = calculateTotals()

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Loading estimate...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!estimate) {
    return null
  }

  // Check if estimate can be edited
  if (estimate.invoice_generated) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold mb-2">Cannot Edit Estimate</h2>
              <p className="text-muted-foreground mb-4">
                This estimate has already been converted to an invoice and can no longer be edited.
              </p>
              <Button onClick={() => router.push(`/dashboard/estimates/view/${estimateId}`)}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Estimate
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => router.push(`/dashboard/estimates/view/${estimateId}`)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Edit Estimate</h1>
            <p className="text-muted-foreground">
              {estimate.estimate_number} - {clientName || estimate.client_name}
            </p>
          </div>
        </div>
        
        <Button onClick={handleSave} disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </>
          )}
        </Button>
      </div>

      {/* Client Information */}
      <Card>
        <CardHeader>
          <CardTitle>Client Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="clientName">Client Name</Label>
              <Input
                id="clientName"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Enter client name"
              />
            </div>
            <div>
              <Label htmlFor="clientEmail">Client Email</Label>
              <Input
                id="clientEmail"
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="Enter client email"
              />
            </div>
            <div>
              <Label htmlFor="clientPhone">Client Phone</Label>
              <Input
                id="clientPhone"
                type="tel"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="Enter client phone"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="jcrNumber">JCR Number</Label>
              <Input
                id="jcrNumber"
                value={jcrNumber}
                onChange={(e) => setJcrNumber(e.target.value)}
                placeholder="Enter JCR number"
              />
            </div>
            <div>
              <Label htmlFor="discount">Discount (%)</Label>
              <Input
                id="discount"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={discountPercentage}
                onChange={(e) => setDiscountPercentage(parseFloat(e.target.value) || 0)}
              />
            </div>
            <div>
              <Label htmlFor="commission">Commission (%)</Label>
              <Input
                id="commission"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={commissionPercentage}
                onChange={(e) => setCommissionPercentage(parseFloat(e.target.value) || 0)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Chemicals/Services */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Chemicals & Services</CardTitle>
          <Button size="sm" onClick={addChemicalRow}>
            <Plus className="h-4 w-4 mr-2" />
            Add Item
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {chemicals.map((chem, index) => (
              <div key={chem.id} className="flex items-center gap-2 p-3 border rounded-lg">
                <div className="flex-1 grid grid-cols-5 gap-2">
                  <Input
                    placeholder="Chemical/Service Name"
                    value={chem.name}
                    onChange={(e) => updateChemical(chem.id, 'name', e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder="Quantity"
                    value={chem.quantity || ''}
                    onChange={(e) => updateChemical(chem.id, 'quantity', parseFloat(e.target.value) || 0)}
                  />
                  <Input
                    placeholder="Unit"
                    value={chem.unit}
                    onChange={(e) => updateChemical(chem.id, 'unit', e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder="Rate"
                    value={chem.rate || ''}
                    onChange={(e) => updateChemical(chem.id, 'rate', parseFloat(e.target.value) || 0)}
                  />
                  <Input
                    type="number"
                    placeholder="Amount"
                    value={chem.amount.toFixed(2)}
                    readOnly
                    className="bg-gray-50"
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeChemical(chem.id)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}

            {chemicals.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <p>No items added yet</p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={addChemicalRow}
                  className="mt-2"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Item
                </Button>
              </div>
            )}
          </div>

          {/* Totals */}
          {chemicals.length > 0 && (
            <div className="mt-6 pt-6 border-t">
              <div className="max-w-md ml-auto space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-medium">GHS {totals.subtotal.toFixed(2)}</span>
                </div>
                {discountPercentage > 0 && (
                  <div className="flex justify-between text-red-600">
                    <span>Discount ({discountPercentage}%):</span>
                    <span>-GHS {totals.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                {commissionPercentage > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Commission ({commissionPercentage}%):</span>
                    <span>+GHS {totals.commissionAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold border-t pt-2">
                  <span>Total Amount:</span>
                  <span>GHS {totals.total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Notes */}
      <Card>
        <CardHeader>
          <CardTitle>Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Add any additional notes or comments..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
          />
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex justify-end space-x-3">
        <Button 
          variant="outline" 
          onClick={() => router.push(`/dashboard/estimates/view/${estimateId}`)}
        >
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
