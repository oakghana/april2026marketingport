"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus } from "lucide-react"
import Link from "next/link"
import { SortableTable, type Column } from "@/components/ui/sortable-table"
import { useAuth } from "@/lib/auth-context"
import { filterDataByRole } from "@/lib/role-permissions"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { generatePDF } from "@/lib/pdf-generator"
import { useToast } from "@/hooks/use-toast"
import { useEffect, useState } from "react"

interface Request {
  id: string
  title: string
  type: string
  requestedBy: string
  department: string
  status: string
  priority: string
  date: string
  amount: string
  location: string
  region: string
  createdBy: string
}

export default function RequestsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [requests, setRequests] = useState<Request[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchRequests() {
      try {
        setLoading(true)
        const response = await fetch("/api/pest-requests")
        if (!response.ok) throw new Error("Failed to fetch requests")
        const data = await response.json()

        const transformedData: Request[] =
          data.requests?.map((req: any) => ({
            id: req.id,
            title: req.service_type?.name || "Pest Control Request",
            type: "Pest Control",
            requestedBy: req.requested_by_user?.full_name || req.requested_by_user?.email || "Unknown",
            department: req.location?.name || "N/A",
            status: req.status || "pending",
            priority: req.priority || "medium",
            date: new Date(req.created_at).toLocaleDateString(),
            amount: "N/A",
            location: req.location?.name || "N/A",
            region: req.location?.region || "N/A",
            createdBy: req.requested_by,
          })) || []

        setRequests(transformedData)
      } catch (error) {
        console.error("[v0] Error fetching requests:", error)
        toast({
          title: "Error",
          description: "Failed to load requests",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    fetchRequests()
  }, [toast])

  const filteredRequests = user
    ? filterDataByRole(
        requests,
        user.role_name || "non-staff",
        user.location_id?.toString(),
        user.id,
        user.location_id?.toString(),
      )
    : []

  const getStatusVariant = (status: string) => {
    if (status === "completed" || status === "approved") return "default"
    if (status === "rejected") return "destructive"
    if (status.includes("pending")) return "secondary"
    return "outline"
  }

  const getPriorityVariant = (priority: string) => {
    if (priority === "high") return "destructive"
    if (priority === "medium") return "default"
    return "secondary"
  }

  const handleAction = (action: string, item: Request) => {
    switch (action) {
      case "view":
        toast({ title: "Opening request details", description: `Viewing ${item.id}` })
        break
      case "edit":
        toast({ title: "Opening editor", description: `Editing ${item.id}` })
        break
      case "approve":
        toast({ title: "Request approved", description: `${item.id} has been approved` })
        break
      case "reject":
        toast({ title: "Request rejected", description: `${item.id} has been rejected` })
        break
      case "download":
        generatePDF({
          title: "Request Details",
          subtitle: `Request ID: ${item.id}`,
          date: new Date().toLocaleDateString(),
          data: [item],
          columns: [
            { key: "id", label: "Request ID" },
            { key: "title", label: "Title" },
            { key: "type", label: "Type" },
            { key: "requestedBy", label: "Requested By" },
            { key: "department", label: "Department" },
            { key: "status", label: "Status" },
            { key: "priority", label: "Priority" },
            { key: "date", label: "Date" },
            { key: "amount", label: "Amount" },
          ],
        })
        break
    }
  }

  const columns: Column<Request>[] = [
    { key: "id", label: "Request ID", sortable: true },
    { key: "title", label: "Title", sortable: true },
    {
      key: "type",
      label: "Type",
      sortable: true,
      render: (item) => <Badge variant="outline">{item.type}</Badge>,
    },
    { key: "requestedBy", label: "Requested By", sortable: true },
    { key: "department", label: "Department", sortable: true },
    { key: "location", label: "Location", sortable: true },
    {
      key: "priority",
      label: "Priority",
      sortable: true,
      render: (item) => <Badge variant={getPriorityVariant(item.priority)}>{item.priority}</Badge>,
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (item) => <Badge variant={getStatusVariant(item.status)}>{item.status}</Badge>,
    },
    { key: "date", label: "Date", sortable: true },
    { key: "amount", label: "Amount", sortable: true },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
      render: (item) => (
        <Select onValueChange={(value) => handleAction(value, item)}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Actions" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="view">View Details</SelectItem>
            <SelectItem value="edit">Edit</SelectItem>
            <SelectItem value="download">Download PDF</SelectItem>
            <SelectItem value="approve">Approve</SelectItem>
            <SelectItem value="reject">Reject</SelectItem>
          </SelectContent>
        </Select>
      ),
    },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-muted-foreground">Loading requests...</div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-muted-foreground">Please log in to view requests</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Requests</h1>
          <p className="text-muted-foreground mt-1">
            Manage all service requests {user?.location_id && `for your location`}
          </p>
        </div>
        <Link href="/dashboard/requests/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Request
          </Button>
        </Link>
      </div>

      {/* Sortable Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Requests</CardTitle>
          <CardDescription>Sortable and searchable request list</CardDescription>
        </CardHeader>
        <CardContent>
          <SortableTable
            data={filteredRequests}
            columns={columns}
            searchKeys={["id", "title", "requestedBy", "department", "location"]}
            searchPlaceholder="Search requests..."
            emptyMessage="No requests found"
          />
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{filteredRequests.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {filteredRequests.filter((r) => r.status.includes("pending")).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Approved</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {filteredRequests.filter((r) => r.status === "approved" || r.status === "completed").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">In Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {filteredRequests.filter((r) => r.status === "in_progress").length}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
