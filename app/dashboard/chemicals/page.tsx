"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Loader2 } from "lucide-react"
import { SortableTable, type Column } from "@/components/ui/sortable-table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

interface Chemical {
  id: number
  name: string
  unit: string
  rate: number
  status: string
  category: string
  description: string
  created_at: string
  updated_at: string
}

export default function ChemicalsPage() {
  const { toast } = useToast()
  const [chemicals, setChemicals] = useState<Chemical[]>([])
  const [loading, setLoading] = useState(true)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [selectedChemical, setSelectedChemical] = useState<Chemical | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "",
    unit: "",
    rate: "",
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchChemicals()
  }, [])

  const fetchChemicals = async () => {
    try {
      const res = await fetch("/api/chemicals")
      const data = await res.json()

      console.log("[v0] Chemicals API response:", data)

      if (data.success) {
        // API returns data.data, not data.chemicals
        setChemicals(data.data || [])
      } else {
        throw new Error(data.error)
      }
    } catch (error: any) {
      console.error("[v0] Error fetching chemicals:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to load chemicals",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAction = async (action: string, item: Chemical) => {
    switch (action) {
      case "inactive":
        try {
          const res = await fetch("/api/chemicals", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: item.id, status: "inactive" }),
          })
          const data = await res.json()
          if (data.success) {
            toast({ title: "Status updated", description: `${item.name} marked as inactive` })
            fetchChemicals()
          }
        } catch (error) {
          toast({ title: "Error", description: "Failed to update status", variant: "destructive" })
        }
        break
      case "active":
        try {
          const res = await fetch("/api/chemicals", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: item.id, status: "active" }),
          })
          const data = await res.json()
          if (data.success) {
            toast({ title: "Status updated", description: `${item.name} marked as active` })
            fetchChemicals()
          }
        } catch (error) {
          toast({ title: "Error", description: "Failed to update status", variant: "destructive" })
        }
        break
      case "edit":
        setSelectedChemical(item)
        setFormData({
          name: item.name,
          description: item.description || "",
          category: item.category,
          unit: item.unit,
          rate: item.rate.toString(),
        })
        setEditDialogOpen(true)
        break
      case "delete":
        if (confirm(`Are you sure you want to delete ${item.name}?`)) {
          try {
            const res = await fetch(`/api/chemicals?id=${item.id}`, { method: "DELETE" })
            const data = await res.json()
            if (data.success) {
              toast({ title: "Chemical deleted", description: `${item.name} has been removed` })
              fetchChemicals()
            }
          } catch (error) {
            toast({ title: "Error", description: "Failed to delete chemical", variant: "destructive" })
          }
        }
        break
    }
  }

  const handleSave = async () => {
    if (!formData.name || !formData.category || !formData.unit || !formData.rate) {
      toast({ title: "Validation Error", description: "Please fill all required fields", variant: "destructive" })
      return
    }

    setSaving(true)
    try {
      const body = {
        ...(selectedChemical && { id: selectedChemical.id }),
        name: formData.name,
        description: formData.description,
        category: formData.category,
        unit: formData.unit,
        rate: parseFloat(formData.rate),
      }

      const response = await fetch("/api/chemicals", {
        method: selectedChemical ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: `Chemical ${selectedChemical ? "updated" : "added"} successfully`,
        })
        setEditDialogOpen(false)
        setAddDialogOpen(false)
        setSelectedChemical(null)
        setFormData({ name: "", description: "", category: "", unit: "", rate: "" })
        fetchChemicals()
      } else {
        const data = await response.json()
        toast({ title: "Error", description: data.error || "Failed to save chemical", variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to save chemical", variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  const handleAddNew = () => {
    setSelectedChemical(null)
    setFormData({ name: "", description: "", category: "", unit: "", rate: "" })
    setAddDialogOpen(true)
  }

  const columns: Column<Chemical>[] = [
    { key: "name", label: "Name Of Chemical", sortable: true },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (item) => (
        <Badge
          variant={item.status === "active" ? "default" : "secondary"}
          className={item.status === "active" ? "bg-green-600" : "bg-red-600"}
        >
          {(item.status || "inactive").toUpperCase()}
        </Badge>
      ),
    },
    {
      key: "updated_at",
      label: "Date Updated",
      sortable: true,
      render: (item) => new Date(item.updated_at).toLocaleString(),
    },
    { key: "category", label: "Category", sortable: true },
    {
      key: "rate",
      label: "Rate (GHS)",
      sortable: true,
      render: (item) => `GHS ${item.rate ? Number(item.rate).toFixed(2) : '0.00'}`,
    },
    { key: "unit", label: "Unit", sortable: true },
    {
      key: "actions",
      label: "Action",
      sortable: false,
      render: (item) => (
        <Select onValueChange={(value) => handleAction(value, item)}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Select Action" />
          </SelectTrigger>
          <SelectContent>
            {item.status === "active" ? (
              <SelectItem value="inactive">Make Inactive</SelectItem>
            ) : (
              <SelectItem value="active">Make Active</SelectItem>
            )}
            <SelectItem value="edit">Edit Chemical</SelectItem>
            <SelectItem value="delete" className="text-red-600">
              Delete
            </SelectItem>
          </SelectContent>
        </Select>
      ),
    },
  ]

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading chemicals...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Manage Registered Chemicals</h1>
          <p className="text-muted-foreground mt-1">View and manage all registered chemicals</p>
        </div>
        <Button onClick={handleAddNew}>
          <Plus className="mr-2 h-4 w-4" />
          Add Chemical
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>QCC's Registered Chemicals</CardTitle>
          <CardDescription>Showing {chemicals.length} registered chemicals</CardDescription>
        </CardHeader>
        <CardContent>
          <SortableTable
            data={chemicals}
            columns={columns}
            searchKeys={["name", "category", "unit"]}
            searchPlaceholder="Search chemicals..."
            emptyMessage="No chemicals found"
          />
        </CardContent>
      </Card>

      {/* Add Chemical Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Chemical</DialogTitle>
            <DialogDescription>Enter the details of the new chemical</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Chemical Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter chemical name"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="category">Category *</Label>
              <Input
                id="category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="e.g., Insecticide, Herbicide"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="unit">Unit of Measure *</Label>
              <Input
                id="unit"
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                placeholder="e.g., Liters, Kg"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="rate">Rate (GHS) *</Label>
              <Input
                id="rate"
                type="number"
                step="0.01"
                value={formData.rate}
                onChange={(e) => setFormData({ ...formData, rate: e.target.value })}
                placeholder="0.00"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional description"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Adding..." : "Add Chemical"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Chemical Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Chemical</DialogTitle>
            <DialogDescription>Update the chemical details</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">Chemical Name *</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter chemical name"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-category">Category *</Label>
              <Input
                id="edit-category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="e.g., Insecticide, Herbicide"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-unit">Unit of Measure *</Label>
              <Input
                id="edit-unit"
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                placeholder="e.g., Liters, Kg"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-rate">Rate (GHS) *</Label>
              <Input
                id="edit-rate"
                type="number"
                step="0.01"
                value={formData.rate}
                onChange={(e) => setFormData({ ...formData, rate: e.target.value })}
                placeholder="0.00"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional description"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
