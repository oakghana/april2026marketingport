"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { MoreVertical, Search, Edit, Trash2, Eye } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"

interface Request {
  id: string
  service_type: string
  description: string
  created_at: string
  status: string
  assigned_to: string | null
  location: { name: string; region: string } | null
  requested_by_user: { full_name: string; email: string } | null
  priority: string
}

export default function MyRequestsPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [requests, setRequests] = useState<Request[]>([])
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()
  const { user } = useAuth()

  useEffect(() => {
    const fetchMyRequests = async () => {
      if (!user?.id) {
        setLoading(false)
        return
      }

      try {
        console.log("[v0] Fetching pest requests for user:", user.id, "role:", user.role_name)
        const response = await fetch(`/api/pest-requests?userId=${user.id}&userRole=${user.role_name}`)

        if (response.ok) {
          const result = await response.json()
          if (result.success && Array.isArray(result.data)) {
            console.log("[v0] Loaded", result.data.length, "pest requests")
            setRequests(result.data)
          } else {
            console.error("[v0] Invalid response format:", result)
            setRequests([])
          }
        } else {
          console.error("[v0] Failed to fetch requests, status:", response.status)
          setRequests([])
          toast({
            title: "Error",
            description: "Failed to load your requests",
            variant: "destructive",
          })
        }
      } catch (error) {
        console.error("[v0] Error fetching requests:", error)
        setRequests([])
        toast({
          title: "Error",
          description: "Failed to load your requests",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    fetchMyRequests()
  }, [user, toast])

  const filteredRequests = Array.isArray(requests)
    ? requests.filter(
        (request) =>
          request.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          request.service_type?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          request.status?.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : []

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "approved":
        return "default"
      case "pending":
        return "secondary"
      case "rejected":
        return "destructive"
      case "completed":
        return "default"
      default:
        return "outline"
    }
  }

  const canDelete = (status: string) => {
    return status?.toLowerCase() === "pending"
  }

  const handleDelete = async (id: string, status: string) => {
    if (!canDelete(status)) {
      toast({
        title: "Cannot delete",
        description: "You cannot delete an approved request. Only administrators can delete approved requests.",
        variant: "destructive",
      })
      return
    }

    if (!confirm("Are you sure you want to delete this request?")) return

    try {
      const response = await fetch(`/api/pest-requests/${id}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setRequests(requests.filter((r) => r.id !== id))
        toast({
          title: "Request deleted",
          description: "Your request has been deleted successfully",
        })
      } else {
        throw new Error("Failed to delete")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete request",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Requests</h1>
          <p className="text-muted-foreground mt-1">View and manage all your service requests</p>
        </div>
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">Loading your requests...</CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">My Requests</h1>
        <p className="text-muted-foreground mt-1">View and manage all your service requests</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>All My Requests</CardTitle>
              <CardDescription>Track the status of your requests</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative w-64">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search requests..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                />
              </div>
              <Button asChild>
                <Link href="/dashboard/requests/new">New Request</Link>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredRequests.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-muted-foreground mb-4">
                {searchQuery ? "No requests found matching your search" : "You haven't created any requests yet"}
              </p>
              {!searchQuery && (
                <Button asChild>
                  <Link href="/dashboard/requests/new">Create Your First Request</Link>
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Request ID</TableHead>
                  <TableHead>Service Type</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRequests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell className="font-medium">#{request.id.slice(0, 8)}</TableCell>
                    <TableCell className="capitalize">{request.service_type || "N/A"}</TableCell>
                    <TableCell>
                      {request.location
                        ? `${request.location.name}${request.location.region ? ` (${request.location.region})` : ""}`
                        : "N/A"}
                    </TableCell>
                    <TableCell className="capitalize">{request.priority || "N/A"}</TableCell>
                    <TableCell>{new Date(request.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge variant={getStatusColor(request.status)}>{request.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/dashboard/pest-requests/${request.id}`}>
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </Link>
                          </DropdownMenuItem>
                          {request.status?.toLowerCase() === "pending" && (
                            <DropdownMenuItem asChild>
                              <Link href={`/dashboard/pest-requests/${request.id}/edit`}>
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
                              </Link>
                            </DropdownMenuItem>
                          )}
                          {canDelete(request.status) && (
                            <DropdownMenuItem
                              onClick={() => handleDelete(request.id, request.status)}
                              className="text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
