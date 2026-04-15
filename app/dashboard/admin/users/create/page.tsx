"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createUserWithAuth } from "@/app/actions/user-actions"
import { useToast } from "@/hooks/use-toast"
import { SearchableSelect } from "@/components/ui/searchable-select"

export default function CreateUserPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [departments, setDepartments] = useState<Array<{ id: number; name: string }>>([])
  const [locations, setLocations] = useState<Array<{ id: number; name: string; region: string }>>([])
  const [ranks, setRanks] = useState<Array<{ id: number; name: string }>>([])
  const [roles, setRoles] = useState<Array<{ id: number; name: string; display_name: string }>>([])
  const [loadingLookups, setLoadingLookups] = useState(true)

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    phoneNumber: "",
    employeeId: "",
    userType: "",
    workflowRole: "",
    location: "",
    department: "",
    rank: "",
    hodId: "",
    permissions: {
      canApproveRequests: false,
      canProcessRequests: false,
      canInvoice: false,
      canAdmin: false,
    },
  })

  useEffect(() => {
    const fetchLookupData = async () => {
      try {
        console.log("[v0] Fetching lookup data...")
        const [deptRes, locRes, rankRes, roleRes] = await Promise.all([
          fetch("/api/lookup/departments"),
          fetch("/api/lookup/locations"),
          fetch("/api/lookup/ranks"),
          fetch("/api/lookup/roles"),
        ])

        if (deptRes.ok) {
          const deptData = await deptRes.json()
          console.log("[v0] Departments data:", deptData)
          setDepartments(deptData.departments || deptData || [])
        }
        if (locRes.ok) {
          const locData = await locRes.json()
          console.log("[v0] Locations data:", locData)
          setLocations(locData.locations || locData || [])
        }
        if (rankRes.ok) {
          const rankData = await rankRes.json()
          console.log("[v0] Ranks data:", rankData)
          setRanks(rankData.ranks || rankData || [])
        }
        if (roleRes.ok) {
          const roleData = await roleRes.json()
          console.log("[v0] Roles data:", roleData)
          setRoles(roleData.roles || roleData || [])
        }
      } catch (error) {
        console.error("[v0] Error fetching lookup data:", error)
        toast({
          title: "Warning",
          description: "Some dropdown options may not be available",
          variant: "destructive",
        })
      } finally {
        setLoadingLookups(false)
      }
    }

    fetchLookupData()
  }, [toast])

  const selectedRole = roles.find((r) => r.id.toString() === formData.workflowRole)
  const isNonStaffRole = selectedRole?.name === "non-staff"

  const handleRoleChange = (value: string) => {
    const role = roles.find((r) => r.id.toString() === value)
    const isNonStaff = role?.name === "non-staff"

    if (isNonStaff) {
      // Clear staff-specific fields when non-staff is selected
      setFormData({
        ...formData,
        workflowRole: value,
        userType: "non-staff", // Set user type based on role
        department: "",
        rank: "",
        employeeId: "",
        location: "",
        hodId: "",
        permissions: {
          canApproveRequests: false,
          canProcessRequests: false,
          canInvoice: false,
          canAdmin: false,
        },
      })
    } else {
      setFormData({ ...formData, workflowRole: value, userType: "staff" }) // Set user type based on role
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      console.log("[v0] Submitting user creation:", formData.email)

      // Validate required fields
      if (!formData.location) {
        toast({
          title: "Validation Error",
          description: "Regional location is required for all users",
          variant: "destructive",
        })
        setIsLoading(false)
        return
      }

      // Ensure userType is set based on role before submitting
      const selectedRole = roles.find((r) => r.id.toString() === formData.workflowRole)
      const userType = selectedRole?.name === "non-staff" ? "non-staff" : "staff"

      // Validate staff-specific required fields
      if (userType === "staff" && !formData.department) {
        toast({
          title: "Validation Error",
          description: "Department is required for staff users",
          variant: "destructive",
        })
        setIsLoading(false)
        return
      }

      const submissionData = {
        ...formData,
        userType, // Ensure userType is always set correctly
      }

      const result = await createUserWithAuth(submissionData)
      
      console.log("[Frontend] Received result from createUserWithAuth:", JSON.stringify(result, null, 2))

      if (result.success) {
        console.log("[Frontend] Success! Showing success toast")
        toast({
          title: "Success",
          description: "User created successfully! They can now log in with their credentials.",
        })
        router.push("/dashboard/admin/users")
      } else {
        console.error("[Frontend] User creation failed. Full error:", JSON.stringify(result, null, 2))
        const errorMessage = result.error || "Failed to create user"
        console.error("[Frontend] Error message to display:", errorMessage)
        toast({
          title: "User Creation Failed",
          description: errorMessage,
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("[v0] User creation error:", error)
      toast({
        title: "Error",
        description: error.message || "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const refetchLookupData = async () => {
    setLoadingLookups(true)
    try {
      const [deptRes, locRes, rankRes, roleRes] = await Promise.all([
        fetch("/api/lookup/departments"),
        fetch("/api/lookup/locations"),
        fetch("/api/lookup/ranks"),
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
      if (rankRes.ok) {
        const rankData = await rankRes.json()
        setRanks(rankData.ranks || rankData || [])
      }
      if (roleRes.ok) {
        const roleData = await roleRes.json()
        setRoles(roleData.roles || roleData || [])
      }
    } catch (error) {
      console.error("[v0] Error refetching lookup data:", error)
    } finally {
      setLoadingLookups(false)
    }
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
          <h1 className="text-3xl font-bold text-foreground">Create User</h1>
          <p className="text-muted-foreground mt-1">Add a new user to the system</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>User Information</CardTitle>
            <CardDescription>Enter the details for the new user account</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  required
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  required
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password *</Label>
              <Input
                id="password"
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <Input
                  id="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="employeeId">Employee ID</Label>
                <Input
                  id="employeeId"
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="workflowRole">Role *</Label>
              <Select value={formData.workflowRole} onValueChange={handleRoleChange} disabled={loadingLookups}>
                <SelectTrigger id="workflowRole">
                  <SelectValue placeholder={loadingLookups ? "Loading roles..." : "Select user role"} />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.id.toString()}>
                      {role.display_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {isNonStaffRole 
                  ? "Non-staff users (clients/external) can submit pest control requests. No department required."
                  : "Staff users belong to a department and have role-based permissions."}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">
                Regional Location *
                {!isNonStaffRole && <span className="text-xs text-muted-foreground ml-2">(Office/Branch)</span>}
              </Label>
              <SearchableSelect
                items={locations.map((loc) => ({
                  id: loc.id,
                  name: `${loc.name}${loc.region ? ` - ${loc.region}` : ''}`,
                  region: loc.region,
                }))}
                value={formData.location}
                onValueChange={(value) => setFormData({ ...formData, location: value })}
                placeholder={loadingLookups ? "Loading..." : "Select regional location"}
                searchPlaceholder="Search locations..."
                emptyText="No location found."
                disabled={loadingLookups}
                allowAdd={true}
                addLabel="Add new location"
                lookupType="locations"
                onItemAdded={refetchLookupData}
              />
              <p className="text-xs text-muted-foreground">
                {isNonStaffRole 
                  ? "Select the regional location where this client/non-staff user is based."
                  : "Select the office/branch location where this staff member works."}
              </p>
            </div>

            {!isNonStaffRole && (
              <>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="department">Department *</Label>
                    <SearchableSelect
                      items={departments.map((dept) => ({
                        id: dept.id,
                        name: dept.name,
                      }))}
                      value={formData.department}
                      onValueChange={(value) => setFormData({ ...formData, department: value })}
                      placeholder={loadingLookups ? "Loading..." : "Select department"}
                      searchPlaceholder="Search departments..."
                      emptyText="No department found."
                      disabled={loadingLookups}
                      allowAdd={true}
                      addLabel="Add new department"
                      lookupType="departments"
                      onItemAdded={refetchLookupData}
                    />
                    <p className="text-xs text-muted-foreground">Required for staff users</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="rank">Rank/Position</Label>
                    <SearchableSelect
                      items={ranks.map((rank) => ({
                        id: rank.id,
                        name: rank.name,
                      }))}
                      value={formData.rank}
                      onValueChange={(value) => setFormData({ ...formData, rank: value })}
                      placeholder={loadingLookups ? "Loading..." : "Select rank"}
                      searchPlaceholder="Search ranks..."
                      emptyText="No rank found."
                      disabled={loadingLookups}
                      allowAdd={true}
                      addLabel="Add new rank"
                      lookupType="ranks"
                      onItemAdded={refetchLookupData}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="employeeId">Staff Number</Label>
                    <Input
                      id="employeeId"
                      value={formData.employeeId}
                      onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                      placeholder="e.g., EMP001"
                    />
                  </div>
                </div>

                {formData.workflowRole === "staff" && (
                  <div className="space-y-2">
                    <Label htmlFor="hodId">Assign to HOD</Label>
                    <Select
                      value={formData.hodId}
                      onValueChange={(value) => setFormData({ ...formData, hodId: value })}
                    >
                      <SelectTrigger id="hodId">
                        <SelectValue placeholder="Select HOD for approval workflow" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hod-1">Kofi Asante - Marketing</SelectItem>
                        <SelectItem value="hod-2">Ama Mensah - Finance</SelectItem>
                        <SelectItem value="hod-3">Kwame Boateng - Operations</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Staff requests will be routed to this HOD for approval before marketing
                    </p>
                  </div>
                )}
              </>
            )}

            <div className="space-y-2">
              <Label>User Permissions</Label>
              <div className="rounded-lg border p-4 bg-muted/50">
                <p className="text-sm text-muted-foreground">
                  {isNonStaffRole
                    ? "Non-staff users can only submit pest control requests. No additional permissions available."
                    : "User permissions are managed through the assigned role. The selected role determines what actions this user can perform in the system."}
                </p>
              </div>
            </div>

            <div className="flex gap-4 pt-4">
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating User...
                  </>
                ) : (
                  "Create User"
                )}
              </Button>
              <Button type="button" variant="outline" asChild disabled={isLoading}>
                <Link href="/dashboard/admin/users">Cancel</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
