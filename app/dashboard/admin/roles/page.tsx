"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { UserPlus, Search, Shield, Eye, Edit, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { getRoleDisplayName, getRoleDescription, getRoleScope, type UserRole } from "@/lib/mock-auth"

interface UserAssignment {
  id: string
  name: string
  email: string
  role: UserRole
  department: string
  location: string
  hodName?: string
  isActive: boolean
  createdAt: string
}

const mockUserAssignments: UserAssignment[] = [
  {
    id: "1",
    name: "Kwaku Appiah Ohemeng",
    email: "admin@qccgh.com",
    role: "admin",
    department: "Administration",
    location: "Accra",
    isActive: true,
    createdAt: "2024-01-15",
  },
  {
    id: "2",
    name: "Ama Serwaa Mensah",
    email: "director@qccgh.com",
    role: "director",
    department: "Executive",
    location: "Accra",
    isActive: true,
    createdAt: "2024-01-20",
  },
  {
    id: "3",
    name: "Kofi Asante",
    email: "hod@qccgh.com",
    role: "hod",
    department: "Marketing",
    location: "Accra",
    isActive: true,
    createdAt: "2024-02-01",
  },
  {
    id: "4",
    name: "Erica Pinamang Peprah",
    email: "marketing.head@qccgh.com",
    role: "marketing-head",
    department: "Marketing",
    location: "Head Office",
    isActive: true,
    createdAt: "2024-02-10",
  },
  {
    id: "5",
    name: "Abena Osei",
    email: "marketing.staff@qccgh.com",
    role: "marketing-staff",
    department: "Marketing",
    location: "Head Office",
    isActive: true,
    createdAt: "2024-02-15",
  },
  {
    id: "6",
    name: "Yaw Boateng",
    email: "regional@qccgh.com",
    role: "regional-marketing",
    department: "Marketing",
    location: "Kumasi",
    isActive: true,
    createdAt: "2024-03-01",
  },
  {
    id: "7",
    name: "Akosua Mensah",
    email: "accounts@qccgh.com",
    role: "accounts",
    department: "Finance",
    location: "Accra",
    isActive: true,
    createdAt: "2024-03-10",
  },
  {
    id: "8",
    name: "Akua Mensah",
    email: "staff@qccgh.com",
    role: "staff",
    department: "Operations",
    location: "Takoradi",
    hodName: "Kofi Asante",
    isActive: true,
    createdAt: "2024-03-15",
  },
]

export default function RoleManagementPage() {
  const [users, setUsers] = useState<UserAssignment[]>(mockUserAssignments)
  const [searchQuery, setSearchQuery] = useState("")
  const [filterRole, setFilterRole] = useState<string>("all")
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<UserAssignment | null>(null)

  const [departments, setDepartments] = useState<Array<{ id: number; name: string }>>([])
  const [locations, setLocations] = useState<Array<{ id: number; name: string; region: string }>>([])
  const [rolesData, setRoles] = useState<Array<{ id: number; name: string; display_name: string }>>([])
  const [loadingLookups, setLoadingLookups] = useState(true)

  const [formData, setFormData] = useState({
    userId: "",
    role: "" as UserRole,
    location: "",
    hodId: "",
    managedDepartment: "",
  })

  useEffect(() => {
    const fetchLookupData = async () => {
      try {
        const [deptRes, locRes, roleRes] = await Promise.all([
          fetch("/api/lookup/departments"),
          fetch("/api/lookup/locations"),
          fetch("/api/lookup/roles"),
        ])

        if (deptRes.ok) {
          const deptData = await deptRes.json()
          setDepartments(deptData.departments || deptData || [])
        }
        if (locRes.ok) {
          const locData = await locRes.json()
          setLocations(locData.locations || locData || [])
        }
        if (roleRes.ok) {
          const roleData = await roleRes.json()
          setRoles(roleData.roles || roleData || [])
        }
      } catch (error) {
        console.error("[v0] Error fetching lookup data:", error)
      } finally {
        setLoadingLookups(false)
      }
    }

    fetchLookupData()
  }, [])

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesRole = filterRole === "all" || user.role === filterRole
    return matchesSearch && matchesRole
  })

  const handleAssignRole = () => {
    toast.success("Role assigned successfully", {
      description: `User has been assigned the ${getRoleDisplayName(formData.role)} role.`,
    })
    setAssignDialogOpen(false)
    setFormData({ userId: "", role: "" as UserRole, location: "", hodId: "", managedDepartment: "" }) // Reset managedDepartment field
  }

  const handleViewRole = (user: UserAssignment) => {
    setSelectedUser(user)
    setViewDialogOpen(true)
  }

  const handleToggleStatus = (userId: string) => {
    setUsers(users.map((user) => (user.id === userId ? { ...user, isActive: !user.isActive } : user)))
    toast.success("User status updated")
  }

  const handleDeleteUser = (userId: string) => {
    setUsers(users.filter((user) => user.id !== userId))
    toast.success("User removed from system")
  }

  const roles: UserRole[] = rolesData.map((role) => role.name) as UserRole[]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Role Management</h1>
        <p className="text-muted-foreground">Assign and manage user roles across the system</p>
      </div>

      {/* Role Overview Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.length}</div>
            <p className="text-xs text-muted-foreground">{users.filter((u) => u.isActive).length} active</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Active Roles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">9</div>
            <p className="text-xs text-muted-foreground">System-wide roles</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Pending Assignments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">No pending actions</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>User Role Assignments</CardTitle>
              <CardDescription>Manage user roles and permissions</CardDescription>
            </div>
            <Button onClick={() => setAssignDialogOpen(true)}>
              <UserPlus className="mr-2 h-4 w-4" />
              Assign Role
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="mb-4 flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filterRole} onValueChange={setFilterRole}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {rolesData.map((role) => (
                  <SelectItem key={role.id} value={role.name}>
                    {role.display_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Users Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                      No users found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{user.name}</div>
                          <div className="text-sm text-muted-foreground">{user.email}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="gap-1">
                          <Shield className="h-3 w-3" />
                          {getRoleDisplayName(user.role)}
                        </Badge>
                      </TableCell>
                      <TableCell>{user.department}</TableCell>
                      <TableCell>{user.location}</TableCell>
                      <TableCell>
                        <Badge variant={user.isActive ? "default" : "secondary"}>
                          {user.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleViewRole(user)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleToggleStatus(user.id)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteUser(user.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Assign Role Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Assign User Role</DialogTitle>
            <DialogDescription>Assign a role to a user and configure their access permissions</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="user">Select User</Label>
              <Select value={formData.userId} onValueChange={(value) => setFormData({ ...formData, userId: value })}>
                <SelectTrigger id="user">
                  <SelectValue placeholder="Choose a user" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Assign Role</Label>
              <Select
                value={formData.role}
                onValueChange={(value) => setFormData({ ...formData, role: value as UserRole })}
              >
                <SelectTrigger id="role">
                  <SelectValue placeholder="Choose a role" />
                </SelectTrigger>
                <SelectContent>
                  {rolesData.map((role) => (
                    <SelectItem key={role.id} value={role.name}>
                      {role.display_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formData.role && <p className="text-sm text-muted-foreground">{getRoleDescription(formData.role)}</p>}
            </div>

            {formData.role === "hod" && (
              <div className="space-y-2">
                <Label htmlFor="managedDepartment">Managed Department</Label>
                <Select
                  value={formData.managedDepartment}
                  onValueChange={(value) => setFormData({ ...formData, managedDepartment: value })}
                  disabled={loadingLookups}
                >
                  <SelectTrigger id="managedDepartment">
                    <SelectValue placeholder={loadingLookups ? "Loading..." : "Select department to manage"} />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id.toString()}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  This HOD will approve requests from staff in this department
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Select
                value={formData.location}
                onValueChange={(value) => setFormData({ ...formData, location: value })}
                disabled={loadingLookups}
              >
                <SelectTrigger id="location">
                  <SelectValue placeholder={loadingLookups ? "Loading..." : "Select location"} />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id.toString()}>
                      {location.name} {location.region && `(${location.region})`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {formData.role === "staff" && (
              <div className="space-y-2">
                <Label htmlFor="hod">Assign to HOD</Label>
                <Select value={formData.hodId} onValueChange={(value) => setFormData({ ...formData, hodId: value })}>
                  <SelectTrigger id="hod">
                    <SelectValue placeholder="Select HOD for approval" />
                  </SelectTrigger>
                  <SelectContent>
                    {users
                      .filter((u) => u.role === "hod")
                      .map((hod) => (
                        <SelectItem key={hod.id} value={hod.id}>
                          {hod.name} - {hod.department}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Staff requests will be routed to this HOD for approval before marketing
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAssignRole}>Assign Role</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Role Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Role Details</DialogTitle>
            <DialogDescription>View user role information and permissions</DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>User Information</Label>
                <div className="rounded-lg border p-3 space-y-1">
                  <p className="font-medium">{selectedUser.name}</p>
                  <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Assigned Role</Label>
                <div className="rounded-lg border p-3">
                  <Badge variant="outline" className="gap-1 mb-2">
                    <Shield className="h-3 w-3" />
                    {getRoleDisplayName(selectedUser.role)}
                  </Badge>
                  <p className="text-sm text-muted-foreground">{getRoleDescription(selectedUser.role)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Department</Label>
                  <div className="rounded-lg border p-3">
                    <p className="text-sm">{selectedUser.department}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <div className="rounded-lg border p-3">
                    <p className="text-sm">{selectedUser.location}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Scope</Label>
                <div className="rounded-lg border p-3">
                  <p className="text-sm">{getRoleScope(selectedUser.role)}</p>
                </div>
              </div>

              {selectedUser.hodName && (
                <div className="space-y-2">
                  <Label>Reports To</Label>
                  <div className="rounded-lg border p-3">
                    <p className="text-sm">{selectedUser.hodName}</p>
                  </div>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
