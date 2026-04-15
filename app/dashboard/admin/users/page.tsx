"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Search, Plus, MoreVertical, UserCheck, UserX, Edit, Trash2, Loader2, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"

interface User {
  id: string
  full_name: string
  email: string
  role: { name: string; display_name: string } | null
  location: { name: string; region: string } | null
  department: { name: string } | null
  is_active: boolean
  updated_at: string
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [roleFilter, setRoleFilter] = useState("all")
  const [sortField, setSortField] = useState<keyof User | "role_name" | "location_name">("full_name")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const { toast } = useToast()

  useEffect(() => {
    async function fetchUsers() {
      try {
        const response = await fetch("/api/users")
        const data = await response.json()
        setUsers(data.users || [])
      } catch (error) {
        console.error("[v0] Error fetching users:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchUsers()
  }, [])

  const handleSort = (field: keyof User | "role_name" | "location_name") => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const filteredUsers = users
    .filter((user) => {
      const matchesSearch =
        user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesStatus = statusFilter === "all" || (statusFilter === "active" ? user.is_active : !user.is_active)
      const matchesRole = roleFilter === "all" || user.role?.name === roleFilter
      return matchesSearch && matchesStatus && matchesRole
    })
    .sort((a, b) => {
      let aVal: any
      let bVal: any

      if (sortField === "role_name") {
        aVal = a.role?.display_name || ""
        bVal = b.role?.display_name || ""
      } else if (sortField === "location_name") {
        aVal = a.location?.name || ""
        bVal = b.location?.name || ""
      } else {
        aVal = a[sortField as keyof User] || ""
        bVal = b[sortField as keyof User] || ""
      }

      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortDirection === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
      }
      if (typeof aVal === "boolean" && typeof bVal === "boolean") {
        return sortDirection === "asc" ? (aVal === bVal ? 0 : aVal ? 1 : -1) : bVal === aVal ? 0 : bVal ? 1 : -1
      }
      if (aVal instanceof Date && bVal instanceof Date) {
        return sortDirection === "asc" ? aVal.getTime() - bVal.getTime() : bVal.getTime() - aVal.getTime()
      }

      return 0
    })

  const uniqueRoles = Array.from(new Set(users.map((u) => u.role?.display_name).filter(Boolean)))

  const handleToggleStatus = async (userId: string, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !currentStatus }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to update user status")
      }

      toast({
        title: "Success",
        description: `User ${!currentStatus ? "activated" : "deactivated"} successfully`,
      })

      const usersResponse = await fetch("/api/users")
      const usersData = await usersResponse.json()
      setUsers(usersData.users || [])
    } catch (error: any) {
      console.error("[v0] Error updating user status:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to update user status",
        variant: "destructive",
      })
    }
  }

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Are you sure you want to delete ${userName}? This action cannot be undone.`)) {
      return
    }

    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: "DELETE",
      })

      const data = await response.json()

      if (!response.ok) {
        if (Array.isArray(data.blocking) && data.blocking.length) {
          const blockingSummary = data.blocking
            .map((entry: { label?: string; count?: number }) => {
              const label = entry.label || "linked records"
              const count = typeof entry.count === "number" ? ` (${entry.count})` : ""
              return `${label}${count}`
            })
            .join(", ")

          const hint = typeof data.hint === "string" ? ` ${data.hint}` : ""
          throw new Error(`${data.error || "Failed to delete user."} Related data: ${blockingSummary}.${hint}`)
        }

        throw new Error(data.error || "Failed to delete user")
      }

      toast({
        title: "Success",
        description: `User ${userName} deleted successfully`,
      })

      const usersResponse = await fetch("/api/users")
      const usersData = await usersResponse.json()
      setUsers(usersData.users || [])
    } catch (error: any) {
      console.error("[v0] Error deleting user:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to delete user",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">User Management</h1>
          <p className="text-muted-foreground mt-1">Create, activate, and manage user accounts</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/admin/users/create">
            <Plus className="mr-2 h-4 w-4" />
            Create User
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
          <CardDescription>Manage system users and their access</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search users by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {uniqueRoles.map((role) => (
                  <SelectItem key={role} value={role || ""}>
                    {role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th
                        className="text-left p-4 font-medium text-sm cursor-pointer hover:bg-muted/70 transition-colors"
                        onClick={() => handleSort("full_name")}
                      >
                        <div className="flex items-center gap-2">
                          Name
                          {sortField === "full_name" ? (
                            sortDirection === "asc" ? (
                              <ArrowUp className="h-4 w-4" />
                            ) : (
                              <ArrowDown className="h-4 w-4" />
                            )
                          ) : (
                            <ArrowUpDown className="h-4 w-4 opacity-50" />
                          )}
                        </div>
                      </th>
                      <th
                        className="text-left p-4 font-medium text-sm cursor-pointer hover:bg-muted/70 transition-colors"
                        onClick={() => handleSort("email")}
                      >
                        <div className="flex items-center gap-2">
                          Email
                          {sortField === "email" ? (
                            sortDirection === "asc" ? (
                              <ArrowUp className="h-4 w-4" />
                            ) : (
                              <ArrowDown className="h-4 w-4" />
                            )
                          ) : (
                            <ArrowUpDown className="h-4 w-4 opacity-50" />
                          )}
                        </div>
                      </th>
                      <th
                        className="text-left p-4 font-medium text-sm cursor-pointer hover:bg-muted/70 transition-colors"
                        onClick={() => handleSort("role_name")}
                      >
                        <div className="flex items-center gap-2">
                          Role
                          {sortField === "role_name" ? (
                            sortDirection === "asc" ? (
                              <ArrowUp className="h-4 w-4" />
                            ) : (
                              <ArrowDown className="h-4 w-4" />
                            )
                          ) : (
                            <ArrowUpDown className="h-4 w-4 opacity-50" />
                          )}
                        </div>
                      </th>
                      <th
                        className="text-left p-4 font-medium text-sm cursor-pointer hover:bg-muted/70 transition-colors"
                        onClick={() => handleSort("location_name")}
                      >
                        <div className="flex items-center gap-2">
                          Location
                          {sortField === "location_name" ? (
                            sortDirection === "asc" ? (
                              <ArrowUp className="h-4 w-4" />
                            ) : (
                              <ArrowDown className="h-4 w-4" />
                            )
                          ) : (
                            <ArrowUpDown className="h-4 w-4 opacity-50" />
                          )}
                        </div>
                      </th>
                      <th
                        className="text-left p-4 font-medium text-sm cursor-pointer hover:bg-muted/70 transition-colors"
                        onClick={() => handleSort("is_active")}
                      >
                        <div className="flex items-center gap-2">
                          Status
                          {sortField === "is_active" ? (
                            sortDirection === "asc" ? (
                              <ArrowUp className="h-4 w-4" />
                            ) : (
                              <ArrowDown className="h-4 w-4" />
                            )
                          ) : (
                            <ArrowUpDown className="h-4 w-4 opacity-50" />
                          )}
                        </div>
                      </th>
                      <th
                        className="text-left p-4 font-medium text-sm cursor-pointer hover:bg-muted/70 transition-colors"
                        onClick={() => handleSort("updated_at")}
                      >
                        <div className="flex items-center gap-2">
                          Last Updated
                          {sortField === "updated_at" ? (
                            sortDirection === "asc" ? (
                              <ArrowUp className="h-4 w-4" />
                            ) : (
                              <ArrowDown className="h-4 w-4" />
                            )
                          ) : (
                            <ArrowUpDown className="h-4 w-4 opacity-50" />
                          )}
                        </div>
                      </th>
                      <th className="text-right p-4 font-medium text-sm">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="border-t hover:bg-muted/30">
                        <td className="p-4 font-medium">{user.full_name || "N/A"}</td>
                        <td className="p-4 text-sm text-muted-foreground">{user.email}</td>
                        <td className="p-4">
                          <Badge variant="outline">{user.role?.display_name || "No Role"}</Badge>
                        </td>
                        <td className="p-4 text-sm">
                          {user.location ? `${user.location.name} (${user.location.region})` : "N/A"}
                        </td>
                        <td className="p-4">
                          <Badge variant={user.is_active ? "default" : "secondary"}>
                            {user.is_active ? "active" : "inactive"}
                          </Badge>
                        </td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {new Date(user.updated_at).toLocaleDateString()}
                        </td>
                        <td className="p-4 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link href={`/dashboard/admin/users/${user.id}/edit`}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit User
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleToggleStatus(user.id, user.is_active)}>
                                {user.is_active ? (
                                  <>
                                    <UserX className="mr-2 h-4 w-4" />
                                    Deactivate
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="mr-2 h-4 w-4" />
                                    Activate
                                  </>
                                )}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => handleDeleteUser(user.id, user.full_name)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete User
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))}
                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-muted-foreground">
                          No users found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 text-sm text-muted-foreground">
                Showing {filteredUsers.length} of {users.length} users
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
