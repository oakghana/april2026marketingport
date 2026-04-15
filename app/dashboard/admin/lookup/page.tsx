"use client"

import { useState, useEffect, useCallback, useMemo, memo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Edit, Trash2, Loader2, CheckCircle2, XCircle, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Textarea } from "@/components/ui/textarea"

export default function LookupDataPage() {
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [chemicals, setChemicals] = useState<any[]>([])
  const [ranks, setRanks] = useState<any[]>([])
  const [pestServices, setPestServices] = useState<any[]>([])
  const [facilityTypes, setFacilityTypes] = useState<any[]>([])
  const [departments, setDepartments] = useState<any[]>([])
  const [locations, setLocations] = useState<any[]>([])
  const [clients, setClients] = useState<any[]>([])
  const [roles, setRoles] = useState<any[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>("chemicals")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<any | null>(null)
  const [sortField, setSortField] = useState<string>("name")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    level: 1,
    unit: "",
    unit_of_measure: "",
    rate: 0,
    rate_per_unit: 0,
    status: "Active",
    category: "",
    region: "",
    type: "regional",
    address: "",
    gps_code: "",
    email: "",
    phone: "",
    is_active: true,
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      console.log("[v0] Loading lookup data...")

      const [chemicalsRes, ranksRes, servicesRes, facilitiesRes, departmentsRes, locationsRes, clientsRes, rolesRes] =
        await Promise.all([
          fetch("/api/admin/lookup/chemicals"),
          fetch("/api/admin/lookup/ranks"),
          fetch("/api/admin/lookup/pest-services"),
          fetch("/api/admin/lookup/facility-types"),
          fetch("/api/lookup/departments?activeOnly=false"),
          fetch("/api/lookup/locations?activeOnly=false"),
          fetch("/api/admin/lookup/clients"),
          fetch("/api/lookup/roles"),
        ])

      const [chemicalsData, ranksData, servicesData, facilitiesData, departmentsData, locationsData, clientsData, rolesData] =
        await Promise.all([
          chemicalsRes.json(),
          ranksRes.json(),
          servicesRes.json(),
          facilitiesRes.json(),
          departmentsRes.json(),
          locationsRes.json(),
          clientsRes.json(),
          rolesRes.json(),
        ])

      // Parse locations with multiple possible formats
      const parsedLocations = locationsData.locations || locationsData.data || locationsData || []
      
      console.log("[v0] Loaded lookup data:", {
        chemicals: chemicalsData.chemicals?.length || 0,
        ranks: ranksData.ranks?.length || 0,
        services: servicesData.services?.length || 0,
        facilities: facilitiesData.facilities?.length || 0,
        departments: departmentsData.departments?.length || 0,
        locations: Array.isArray(parsedLocations) ? parsedLocations.length : 0,
        clients: clientsData.clients?.length || 0,
        roles: rolesData.roles?.length || 0,
      })

      setChemicals(chemicalsData.chemicals || [])
      setRanks(ranksData.ranks || [])
      setPestServices(servicesData.services || [])
      setFacilityTypes(facilitiesData.facilities || [])
      setDepartments(departmentsData.departments || [])
      setLocations(Array.isArray(parsedLocations) ? parsedLocations : [])
      setClients(clientsData.clients || [])
      setRoles(rolesData.roles || [])
    } catch (error) {
      console.error("[v0] Error loading lookup data:", error)
      toast({
        title: "Error",
        description: "Failed to load lookup data. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  const handleAdd = useCallback(() => {
    setEditingItem(null)
    setFormData({
      name: "",
      description: "",
      level: 1,
      unit: "",
      unit_of_measure: "",
      rate: 0,
      rate_per_unit: 0,
      status: "Active",
      category: "",
      region: "",
      type: "regional",
      address: "",
      gps_code: "",
      email: "",
      phone: "",
      is_active: true,
    })
    setDialogOpen(true)
  }, [])

  const handleEdit = useCallback((item: any) => {
    setEditingItem(item)
    setFormData({
      name: item.name || item.service_name || item.facility_name || "",
      description: item.description || "",
      level: item.level || 1,
      unit: item.unit || item.unit_of_measure || "",
      unit_of_measure: item.unit_of_measure || item.unit || "",
      rate: item.rate || item.rate_per_unit || 0,
      rate_per_unit: item.rate_per_unit || item.rate || 0,
      status: item.status || "Active",
      category: item.category || "",
      region: item.region || "",
      type: item.type || "regional",
      address: item.address || "",
      gps_code: item.gps_code || "",
      email: item.email || "",
      phone: item.phone || "",
      is_active: item.is_active !== false,
    })
    setDialogOpen(true)
  }, [])

  const handleToggleActive = useCallback(async (item: any) => {
    try {
      let endpoint = ""
      let body: any = {}

      if (selectedCategory === "pest-services") {
        endpoint = "/api/admin/lookup/pest-services"
        body = { id: item.id, is_active: !item.is_active }
      } else if (selectedCategory === "facility-types") {
        endpoint = "/api/admin/lookup/facility-types"
        body = { id: item.id, is_active: !item.is_active }
      } else if (selectedCategory === "chemicals") {
        endpoint = "/api/admin/lookup/chemicals"
        body = { id: item.id, is_active: !item.is_active }
      } else if (selectedCategory === "departments") {
        endpoint = "/api/lookup/departments"
        body = { id: item.id, is_active: !item.is_active }
      } else if (selectedCategory === "locations") {
        endpoint = "/api/lookup/locations"
        body = { id: item.id, is_active: !item.is_active }
      } else if (selectedCategory === "ranks") {
        endpoint = "/api/admin/lookup/ranks"
        body = { id: item.id, is_active: !item.is_active }
      } else if (selectedCategory === "clients") {
        endpoint = "/api/admin/lookup/clients"
        body = { id: item.id, is_active: !item.is_active }
      } else if (selectedCategory === "roles") {
        endpoint = "/api/lookup/roles"
        body = { id: item.id, is_active: !item.is_active }
      }

      console.log("[Admin Lookup] Toggling status:", { endpoint, body })
      
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: response.statusText }))
        console.error("[Admin Lookup] Toggle failed:", errorData)
        throw new Error(errorData.error || "Failed to update status")
      }

      toast({
        title: "Success",
        description: "Status updated successfully",
      })
      loadData()
    } catch (error) {
      console.error("[v0] Error toggling status:", error)
      toast({
        title: "Error",
        description: "Failed to update status",
        variant: "destructive",
      })
    }
  }, [selectedCategory, toast])

  const handleSort = useCallback((field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }, [sortField, sortDirection])

  const SortIcon = ({ field }: { field: string }) => {
    if (sortField !== field) {
      return <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
    }
    return sortDirection === "asc" ? (
      <ArrowUp className="ml-2 h-4 w-4" />
    ) : (
      <ArrowDown className="ml-2 h-4 w-4" />
    )
  }

  const handleSave = useCallback(async () => {
    if (!formData.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Name is required",
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)

      let endpoint = ""
      const method = editingItem ? "PATCH" : "POST"
      let body: any = {}

      if (selectedCategory === "chemicals") {
        endpoint = "/api/admin/lookup/chemicals"
        body = {
          id: editingItem?.id,
          name: formData.name,
          unit_of_measure: formData.unit_of_measure || formData.unit,
          rate_per_unit: formData.rate_per_unit || formData.rate,
          is_active: formData.is_active !== undefined ? formData.is_active : true,
          category: formData.category,
        }
      } else if (selectedCategory === "ranks") {
        endpoint = "/api/admin/lookup/ranks"
        body = {
          id: editingItem?.id,
          name: formData.name,
          level: formData.level,
        }
      } else if (selectedCategory === "pest-services") {
        endpoint = "/api/admin/lookup/pest-services"
        body = {
          id: editingItem?.id,
          service_name: formData.name,
          description: formData.description,
          is_active: formData.is_active,
        }
      } else if (selectedCategory === "facility-types") {
        endpoint = "/api/admin/lookup/facility-types"
        body = {
          id: editingItem?.id,
          facility_name: formData.name,
          description: formData.description,
          is_active: formData.is_active,
        }
      } else if (selectedCategory === "departments") {
        endpoint = "/api/lookup/departments"
        body = {
          id: editingItem?.id,
          name: formData.name,
          description: formData.description,
          is_active: formData.is_active,
        }
      } else if (selectedCategory === "locations") {
        endpoint = "/api/lookup/locations"
        body = {
          id: editingItem?.id,
          name: formData.name,
          region: formData.region,
          type: formData.type,
          gps_code: formData.gps_code,
          is_active: formData.is_active,
        }
      } else if (selectedCategory === "clients") {
        endpoint = "/api/admin/lookup/clients"
        body = {
          id: editingItem?.id,
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          address: formData.address,
        }
      } else if (selectedCategory === "roles") {
        endpoint = "/api/lookup/roles"
        body = {
          id: editingItem?.id,
          name: formData.name,
          display_name: formData.name,
          description: formData.description,
        }
      }

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        let errorMessage = "Failed to save item"
        try {
          const error = await response.json()
          errorMessage = error.error || errorMessage
        } catch {
          // If JSON parsing fails, use status text
          errorMessage = response.statusText || errorMessage
        }
        throw new Error(errorMessage)
      }

      toast({
        title: "Success",
        description: editingItem ? "Item updated successfully" : "Item added successfully",
      })
      setDialogOpen(false)
      loadData()
    } catch (error) {
      console.error("[v0] Error saving item:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save item",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }, [formData, selectedCategory, editingItem, toast])

  const handleDelete = useCallback(async (itemId: string | number) => {
    if (!confirm("Are you sure you want to delete this item?")) {
      return
    }

    try {
      let endpoint = ""

      if (selectedCategory === "chemicals") {
        endpoint = `/api/admin/lookup/chemicals?id=${itemId}`
      } else if (selectedCategory === "ranks") {
        endpoint = `/api/admin/lookup/ranks?id=${itemId}`
      } else if (selectedCategory === "pest-services") {
        endpoint = `/api/admin/lookup/pest-services?id=${itemId}`
      } else if (selectedCategory === "facility-types") {
        endpoint = `/api/admin/lookup/facility-types?id=${itemId}`
      } else if (selectedCategory === "departments") {
        endpoint = `/api/lookup/departments?id=${itemId}`
      } else if (selectedCategory === "locations") {
        endpoint = `/api/lookup/locations?id=${itemId}`
      } else if (selectedCategory === "clients") {
        endpoint = `/api/admin/lookup/clients?id=${itemId}`
      } else if (selectedCategory === "roles") {
        endpoint = `/api/lookup/roles?id=${itemId}`
      }

      const response = await fetch(endpoint, { method: "DELETE" })

      if (!response.ok) {
        let errorMessage = "Failed to delete item"
        try {
          const error = await response.json()
          errorMessage = error.error || errorMessage
        } catch {
          // If JSON parsing fails, use status text
          errorMessage = response.statusText || errorMessage
        }
        throw new Error(errorMessage)
      }

      toast({
        title: "Success",
        description: "Item deleted successfully",
      })
      loadData()
    } catch (error) {
      console.error("[v0] Error deleting item:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete item",
        variant: "destructive",
      })
    }
  }, [selectedCategory, toast])

  const getCurrentItems = useMemo(() => {
    let items: any[] = []

    switch (selectedCategory) {
      case "chemicals":
        items = [...chemicals]
        break
      case "ranks":
        items = [...ranks]
        break
      case "pest-services":
        items = [...pestServices]
        break
      case "facility-types":
        items = [...facilityTypes]
        break
      case "departments":
        items = [...departments]
        console.log("[v0] DEBUG - Departments selected:", {
          selectedCategory,
          departmentsStateLength: departments.length,
          departmentsState: departments,
          itemsLength: items.length
        })
        break
      case "locations":
        items = [...locations]
        break
      case "clients":
        items = [...clients]
        break
      case "roles":
        items = [...roles]
        break
      default:
        items = []
    }    // Sort items
    items.sort((a, b) => {
      let aVal: any
      let bVal: any

      // Get the value based on sort field
      if (sortField === "name") {
        aVal = a.name || a.service_name || a.facility_name || ""
      } else if (sortField === "status") {
        if (selectedCategory === "chemicals") {
          aVal = a.status || ""
        } else {
          aVal = a.is_active ? "Active" : "Inactive"
        }
      } else if (sortField === "description") {
        aVal = a.description || ""
      } else if (sortField === "level") {
        aVal = a.level || 0
      } else if (sortField === "region") {
        aVal = a.region || ""
      } else if (sortField === "email") {
        aVal = a.email || ""
      } else if (sortField === "category") {
        aVal = a.category || ""
      } else {
        aVal = ""
      }

      // Get corresponding value for b
      if (sortField === "name") {
        bVal = b.name || b.service_name || b.facility_name || ""
      } else if (sortField === "status") {
        if (selectedCategory === "chemicals") {
          bVal = b.status || ""
        } else {
          bVal = b.is_active ? "Active" : "Inactive"
        }
      } else if (sortField === "description") {
        bVal = b.description || ""
      } else if (sortField === "level") {
        bVal = b.level || 0
      } else if (sortField === "region") {
        bVal = b.region || ""
      } else if (sortField === "email") {
        bVal = b.email || ""
      } else if (sortField === "category") {
        bVal = b.category || ""
      } else {
        bVal = ""
      }

      // Compare values
      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortDirection === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
      }
      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortDirection === "asc" ? aVal - bVal : bVal - aVal
      }

      return 0
    })

    return items
  }, [selectedCategory, chemicals, ranks, pestServices, facilityTypes, departments, locations, clients, roles, sortField, sortDirection])

  if (loading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const currentItems = getCurrentItems
  const totalItems =
    chemicals.length +
    ranks.length +
    pestServices.length +
    facilityTypes.length +
    departments.length +
    locations.length +
    clients.length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Lookup Data Management</h1>
        <p className="text-muted-foreground">Manage system lookup data and reference values</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">7</div>
            <p className="text-xs text-muted-foreground">System-wide categories</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalItems}</div>
            <p className="text-xs text-muted-foreground">Across all categories</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Active Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {pestServices.filter((s) => s.is_active).length +
                facilityTypes.filter((f) => f.is_active).length +
                chemicals.filter((c) => c.is_active).length}
            </div>
            <p className="text-xs text-muted-foreground">Currently in use</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Lookup Categories</CardTitle>
              <CardDescription>Manage reference data for the system</CardDescription>
            </div>
            <Button onClick={handleAdd}>
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
            <TabsList className="grid w-full grid-cols-8">
              <TabsTrigger value="chemicals">Chemicals</TabsTrigger>
              <TabsTrigger value="pest-services">Services</TabsTrigger>
              <TabsTrigger value="facility-types">Facilities</TabsTrigger>
              <TabsTrigger value="ranks">Ranks</TabsTrigger>
              <TabsTrigger value="departments">Departments</TabsTrigger>
              <TabsTrigger value="locations">Locations</TabsTrigger>
              <TabsTrigger value="clients">Clients</TabsTrigger>
              <TabsTrigger value="roles">Roles</TabsTrigger>
            </TabsList>

            <TabsContent value={selectedCategory} className="mt-4">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead 
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => handleSort("name")}
                      >
                        <div className="flex items-center">
                          Name
                          <SortIcon field="name" />
                        </div>
                      </TableHead>
                      <TableHead 
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => handleSort(
                          selectedCategory === "chemicals" ? "category" :
                          selectedCategory === "ranks" ? "level" :
                          selectedCategory === "locations" ? "region" :
                          selectedCategory === "clients" ? "email" :
                          "description"
                        )}
                      >
                        <div className="flex items-center">
                          {selectedCategory === "chemicals" && "Category"}
                          {selectedCategory === "ranks" && "Level"}
                          {selectedCategory === "locations" && "Region"}
                          {selectedCategory === "clients" && "Email"}
                          {(selectedCategory === "pest-services" ||
                            selectedCategory === "facility-types" ||
                            selectedCategory === "departments") &&
                            "Description"}
                          <SortIcon field={
                            selectedCategory === "chemicals" ? "category" :
                            selectedCategory === "ranks" ? "level" :
                            selectedCategory === "locations" ? "region" :
                            selectedCategory === "clients" ? "email" :
                            "description"
                          } />
                        </div>
                      </TableHead>
                      <TableHead 
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => handleSort("status")}
                      >
                        <div className="flex items-center">
                          Status
                          <SortIcon field="status" />
                        </div>
                      </TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentItems.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground">
                          No items found. Click "Add Item" to create one.
                        </TableCell>
                      </TableRow>
                    ) : (
                      currentItems.map((item) => {
                        const isActive = item.is_active
                        
                        return (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">
                              {item.name || item.service_name || item.facility_name}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {selectedCategory === "chemicals" && (item.category || "-")}
                              {selectedCategory === "ranks" && (item.level || "-")}
                              {selectedCategory === "locations" && (item.region || "-")}
                              {selectedCategory === "clients" && (item.email || "-")}
                              {selectedCategory === "roles" && (item.display_name || "-")}
                              {(selectedCategory === "pest-services" ||
                                selectedCategory === "facility-types" ||
                                selectedCategory === "departments") &&
                                (item.description || "-")}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Badge variant={isActive ? "default" : "secondary"}>
                                  {isActive ? (
                                    <CheckCircle2 className="mr-1 h-3 w-3" />
                                  ) : (
                                    <XCircle className="mr-1 h-3 w-3" />
                                  )}
                                  {isActive ? "Active" : "Inactive"}
                                </Badge>
                                <Switch
                                  checked={isActive}
                                  onCheckedChange={() => handleToggleActive(item)}
                                />
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button variant="ghost" size="icon" onClick={() => handleEdit(item)}>
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)}>
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit Item" : "Add New Item"}</DialogTitle>
            <DialogDescription>
              {editingItem ? "Update the lookup item details" : "Add a new lookup item to the category"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter name"
              />
            </div>

            {(selectedCategory === "pest-services" ||
              selectedCategory === "facility-types" ||
              selectedCategory === "departments") && (
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter description"
                  rows={3}
                />
              </div>
            )}

            {(selectedCategory === "pest-services" || selectedCategory === "facility-types") && (
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            )}
            {selectedCategory === "departments" && (
              <div className="flex items-center space-x-2">
                <Switch
                  id="department_is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="department_is_active">Active</Label>
              </div>
            )}

            {selectedCategory === "chemicals" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Input
                    id="category"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="e.g., Insecticide, Rodenticide"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="unit_of_measure">Unit of Measure</Label>
                  <Input
                    id="unit_of_measure"
                    value={formData.unit_of_measure || formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit_of_measure: e.target.value, unit: e.target.value })}
                    placeholder="e.g., LITER, CANISTER, KG"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rate_per_unit">Rate per Unit (GHS)</Label>
                  <Input
                    id="rate_per_unit"
                    type="number"
                    step="0.01"
                    value={formData.rate_per_unit || formData.rate}
                    onChange={(e) => setFormData({ ...formData, rate_per_unit: Number.parseFloat(e.target.value) || 0, rate: Number.parseFloat(e.target.value) || 0 })}
                    placeholder="Enter rate per unit"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="is_active"
                    checked={formData.is_active !== undefined ? formData.is_active : true}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                  />
                  <Label htmlFor="is_active">Active</Label>
                </div>
              </>
            )}

            {selectedCategory === "ranks" && (
              <div className="space-y-2">
                <Label htmlFor="level">Level</Label>
                <Input
                  id="level"
                  type="number"
                  value={formData.level}
                  onChange={(e) => setFormData({ ...formData, level: Number.parseInt(e.target.value) || 1 })}
                  placeholder="Enter level (higher = senior)"
                />
              </div>
            )}

            {selectedCategory === "locations" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="region">Region</Label>
                  <Input
                    id="region"
                    value={formData.region}
                    onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                    placeholder="e.g., Greater Accra, Ashanti"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="type">Type</Label>
                  <Input
                    id="type"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    placeholder="e.g., regional, head_office, port"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gps_code">GPS Code</Label>
                  <Input
                    id="gps_code"
                    value={formData.gps_code}
                    onChange={(e) => setFormData({ ...formData, gps_code: e.target.value })}
                    placeholder="e.g., GA-123-4567"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="location_is_active"
                    checked={formData.is_active}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                  />
                  <Label htmlFor="location_is_active">Active</Label>
                </div>
              </>
            )}

            {selectedCategory === "clients" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="Enter email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="Enter phone number"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Textarea
                    id="address"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Enter address"
                    rows={2}
                  />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>{editingItem ? "Update" : "Add"} Item</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
