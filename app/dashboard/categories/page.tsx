"use client"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SortableTable, type Column } from "@/components/ui/sortable-table"
import { mockCategories } from "@/lib/mock-data"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { generatePDF } from "@/lib/pdf-generator"
import { useToast } from "@/hooks/use-toast"

export default function CategoriesPage() {
  const { toast } = useToast()

  const handleAction = (action: string, item: (typeof mockCategories)[0]) => {
    switch (action) {
      case "inactive":
        toast({ title: "Status updated", description: `${item.name} marked as inactive` })
        break
      case "edit":
        toast({ title: "Opening editor", description: `Editing ${item.name}` })
        break
      case "delete":
        if (confirm(`Are you sure you want to delete ${item.name}?`)) {
          toast({ title: "Category deleted", description: `${item.name} has been removed` })
        }
        break
      case "download":
        generatePDF({
          title: "Category Details",
          subtitle: `Category ID: ${item.categoryId}`,
          date: new Date().toLocaleDateString(),
          data: [item],
          columns: [
            { key: "categoryId", label: "Category ID" },
            { key: "name", label: "Name" },
            { key: "type", label: "Type" },
            { key: "status", label: "Status" },
            { key: "dateRegistered", label: "Date Registered" },
          ],
        })
        break
    }
  }

  const columns: Column<(typeof mockCategories)[0]>[] = [
    { key: "name", label: "Name", sortable: true },
    { key: "categoryId", label: "Category ID", sortable: true },
    { key: "type", label: "Type", sortable: true },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (item) => (
        <Badge
          variant={item.status === "active" ? "default" : "secondary"}
          className={item.status === "active" ? "bg-green-500 hover:bg-green-600" : "bg-red-500 hover:bg-red-600"}
        >
          {item.status.toUpperCase()}
        </Badge>
      ),
    },
    { key: "dateRegistered", label: "Date Registered", sortable: true },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
      render: (item) => (
        <Select onValueChange={(value) => handleAction(value, item)}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Select Action" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="inactive">Make Inactive</SelectItem>
            <SelectItem value="edit">Edit Category</SelectItem>
            <SelectItem value="download">Download PDF</SelectItem>
            <SelectItem value="delete" className="text-red-600">
              Drop Category
            </SelectItem>
          </SelectContent>
        </Select>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Add Categories</h1>
        <p className="text-muted-foreground mt-1">Manage all system categories</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Tabs defaultValue="ranks" className="space-y-6">
            <TabsList className="bg-muted">
              <TabsTrigger value="ranks">Ranks/Positions</TabsTrigger>
              <TabsTrigger value="add-rank">Add Rank</TabsTrigger>
              <TabsTrigger value="add-services">Add Services</TabsTrigger>
              <TabsTrigger value="edit-services">Edit Services</TabsTrigger>
              <TabsTrigger value="add-facilities">Add Facilities</TabsTrigger>
              <TabsTrigger value="add-destination">Add Destination</TabsTrigger>
              <TabsTrigger value="add-clients">Add Clients</TabsTrigger>
              <TabsTrigger value="add-department">Add Department</TabsTrigger>
              <TabsTrigger value="add-chemical">Add Chemical</TabsTrigger>
            </TabsList>

            <TabsContent value="ranks">
              <SortableTable
                data={mockCategories}
                columns={columns}
                searchKeys={["name", "categoryId", "type"]}
                searchPlaceholder="Search categories..."
                emptyMessage="No categories found"
              />
            </TabsContent>

            <TabsContent value="add-rank">
              <div className="text-center text-muted-foreground py-12">Add Rank form will be implemented here</div>
            </TabsContent>

            <TabsContent value="add-services">
              <div className="text-center text-muted-foreground py-12">Add Services form will be implemented here</div>
            </TabsContent>

            <TabsContent value="edit-services">
              <div className="text-center text-muted-foreground py-12">Edit Services form will be implemented here</div>
            </TabsContent>

            <TabsContent value="add-facilities">
              <div className="text-center text-muted-foreground py-12">
                Add Facilities form will be implemented here
              </div>
            </TabsContent>

            <TabsContent value="add-destination">
              <div className="text-center text-muted-foreground py-12">
                Add Destination form will be implemented here
              </div>
            </TabsContent>

            <TabsContent value="add-clients">
              <div className="text-center text-muted-foreground py-12">Add Clients form will be implemented here</div>
            </TabsContent>

            <TabsContent value="add-department">
              <div className="text-center text-muted-foreground py-12">
                Add Department form will be implemented here
              </div>
            </TabsContent>

            <TabsContent value="add-chemical">
              <div className="text-center text-muted-foreground py-12">Add Chemical form will be implemented here</div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
