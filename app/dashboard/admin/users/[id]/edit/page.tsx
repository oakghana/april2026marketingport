"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, ArrowLeft, Eye, EyeOff } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"
import { SearchableSelect } from "@/components/ui/searchable-select"

export default function EditUserPage() {
  const router = useRouter()
  const params = useParams()
  const userId = params.id as string
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [departments, setDepartments] = useState<any[]>([])
  const [locations, setLocations] = useState<any[]>([])
  const [ranks, setRanks] = useState<any[]>([])
  const [roles, setRoles] = useState<any[]>([])
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    staff_number: "",
    department_id: "",
    location_id: "",
    rank: "",
    role_id: "",
    is_active: true,
  })
  const [newPassword, setNewPassword] = useState("")

  useEffect(() => {
    async function loadData() {
      if (!userId) {
        console.error("[v0] No user ID found")
        return
      }

      try {
        setLoading(true)
        
        console.log("[v0] Fetching user data for ID:", userId)

        const [userRes, deptRes, locRes, rankRes, roleRes] = await Promise.all([
          fetch(`/api/users/${userId}`, {
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
            },
          }),
          fetch("/api/lookup/departments", { credentials: 'include' }),
          fetch("/api/lookup/locations", { credentials: 'include' }),
          fetch("/api/lookup/ranks", { credentials: 'include' }),
          fetch("/api/lookup/roles", { credentials: 'include' }),
        ])

        if (!userRes.ok) {
          const errorData = await userRes.json()
          console.error("[v0] User fetch error:", errorData)
          throw new Error(errorData.error || "Failed to fetch user")
        }

        const userData = await userRes.json()
        const deptData = await deptRes.json()
        const locData = await locRes.json()
        const rankData = await rankRes.json()
        const roleData = await roleRes.json()

        console.log("[v0] User data received:", userData)
        console.log("[v0] Lookup data:", { 
          departments: deptData.departments?.length, 
          locations: locData.locations?.length, 
          ranks: rankData.ranks?.length, 
          roles: roleData.roles?.length 
        })

        if (userData.user) {
          const user = userData.user
          
          // Handle both nested (role object) and flat (role_id) structures
          const roleId = user.role_id || user.role?.id
          const deptId = user.department_id || user.department?.id
          const locId = user.location_id || user.location?.id
          
          console.log("[v0] Extracted IDs:", { roleId, deptId, locId, rank: user.rank })

          setFormData({
            full_name: user.full_name || "",
            email: user.email || "",
            phone: user.phone || "",
            staff_number: user.staff_number || "",
            department_id: deptId?.toString() || "",
            location_id: locId?.toString() || "",
            rank: user.rank || "",
            role_id: roleId?.toString() || "",
            is_active: user.is_active ?? true,
          })
        }

        setDepartments(deptData.departments || [])
        setLocations(locData.locations || [])
        setRanks(rankData.ranks || [])
        setRoles(roleData.roles || [])
      } catch (error) {
        console.error("[v0] Error loading data:", error)
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to load user data",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [userId, toast])

  const refetchLookupData = async () => {
    try {
      const [deptRes, locRes, rankRes, roleRes] = await Promise.all([
        fetch("/api/lookup/departments"),
        fetch("/api/lookup/locations"),
        fetch("/api/lookup/ranks"),
        fetch("/api/lookup/roles"),
      ])

      const deptData = await deptRes.json()
      const locData = await locRes.json()
      const rankData = await rankRes.json()
      const roleData = await roleRes.json()

      setDepartments(deptData.departments || [])
      setLocations(locData.locations || [])
      setRanks(rankData.ranks || [])
      setRoles(roleData.roles || [])
    } catch (error) {
      console.error("[v0] Error refetching lookup data:", error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.full_name || !formData.email) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)

      const response = await fetch(`/api/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to update user")
      }

      toast({
        title: "Success",
        description: "User updated successfully",
      })
      router.push("/dashboard/admin/users")
    } catch (error: any) {
      console.error("[v0] Error updating user:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to update user",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = async () => {
    if (!newPassword || newPassword.length < 6) {
      toast({
        title: "Validation Error",
        description: "Password must be at least 6 characters long",
        variant: "destructive",
      })
      return
    }

    try {
      setChangingPassword(true)

      const response = await fetch(`/api/users/${userId}/password`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to change password")
      }

      toast({
        title: "Success",
        description: "Password changed successfully",
      })
      setNewPassword("")
      setShowPassword(false)
    } catch (error: any) {
      console.error("[v0] Error changing password:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to change password",
        variant: "destructive",
      })
    } finally {
      setChangingPassword(false)
    }
  }

  const selectedRole = roles.find((r) => r.id.toString() === formData.role_id)
  const isNonStaffRole = selectedRole?.name === "non-staff"

  const handleRoleChange = (value: string) => {
    const role = roles.find((r) => r.id.toString() === value)
    const isNonStaff = role?.name === "non-staff"

    if (isNonStaff) {
      // Clear staff-specific fields when non-staff is selected
      setFormData({
        ...formData,
        role_id: value,
        department_id: "",
        location_id: "",
        rank: "",
        staff_number: "",
      })
    } else {
      setFormData({ ...formData, role_id: value })
    }
  }

  if (loading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/admin/users">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Edit User</h1>
          <p className="text-muted-foreground mt-1">Update user account details</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>User Information</CardTitle>
          <CardDescription>Update the user's profile and access settings</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="full_name">Full Name *</Label>
                <Input
                  id="full_name"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  disabled
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role *</Label>
                <Select value={formData.role_id} onValueChange={handleRoleChange} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.id.toString()}>
                        {role.display_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {isNonStaffRole && (
                  <p className="text-xs text-muted-foreground">
                    Non-staff users can only submit pest control requests. Staff-specific fields are hidden.
                  </p>
                )}
              </div>

              {!isNonStaffRole && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="staff_number">Staff Number</Label>
                    <Input
                      id="staff_number"
                      value={formData.staff_number}
                      onChange={(e) => setFormData({ ...formData, staff_number: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="department">Department</Label>
                    <SearchableSelect
                      items={departments.map((dept) => ({
                        id: dept.id,
                        name: dept.name,
                        description: dept.description,
                      }))}
                      value={formData.department_id}
                      onValueChange={(value) => setFormData({ ...formData, department_id: value })}
                      placeholder="Select department"
                      searchPlaceholder="Search departments..."
                      emptyText="No department found."
                      allowAdd={true}
                      addLabel="Add new department"
                      lookupType="departments"
                      onItemAdded={refetchLookupData}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <SearchableSelect
                      items={locations.map((loc) => ({
                        id: loc.id,
                        name: loc.name,
                        region: loc.region,
                      }))}
                      value={formData.location_id}
                      onValueChange={(value) => setFormData({ ...formData, location_id: value })}
                      placeholder="Select location"
                      searchPlaceholder="Search locations..."
                      emptyText="No location found."
                      allowAdd={true}
                      addLabel="Add new location"
                      lookupType="locations"
                      onItemAdded={refetchLookupData}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="rank">Rank</Label>
                    <SearchableSelect
                      items={ranks.map((rank) => ({
                        id: rank.id,
                        name: rank.name,
                      }))}
                      value={ranks.find((r) => r.name === formData.rank)?.id.toString() || ""}
                      onValueChange={(value) => {
                        const selectedRank = ranks.find((r) => r.id.toString() === value)
                        setFormData({ ...formData, rank: selectedRank?.name || "" })
                      }}
                      placeholder="Select rank"
                      searchPlaceholder="Search ranks..."
                      emptyText="No rank found."
                      allowAdd={true}
                      addLabel="Add new rank"
                      lookupType="ranks"
                      onItemAdded={refetchLookupData}
                    />
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.is_active ? "active" : "inactive"}
                  onValueChange={(value) => setFormData({ ...formData, is_active: value === "active" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex gap-4">
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update User
              </Button>
              <Button type="button" variant="outline" onClick={() => router.push("/dashboard/admin/users")}>
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
          <CardDescription>Set a new password for this user</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new_password">New Password</Label>
              <div className="relative">
                <Input
                  id="new_password"
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password (min. 6 characters)"
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">Password must be at least 6 characters long</p>
            </div>

            <Button type="button" onClick={handlePasswordChange} disabled={changingPassword || !newPassword}>
              {changingPassword && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Change Password
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
