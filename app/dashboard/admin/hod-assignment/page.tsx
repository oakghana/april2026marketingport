"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Building2, User, Check, X, Loader2, AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Department {
  id: number
  name: string
  description: string
  hod_id: string | null
  hod?: {
    id: string
    full_name: string
    email: string
  }
}

interface User {
  id: string
  full_name: string
  email: string
  department_id: number | null
  role: { name: string; display_name: string } | null
}

export default function HODAssignmentPage() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<number | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      setLoading(true)
      
      // Fetch departments with HOD info
      const deptResponse = await fetch("/api/departments")
      const deptData = await deptResponse.json()
      
      // Fetch all staff users (exclude non-staff)
      const usersResponse = await fetch("/api/users")
      const usersData = await usersResponse.json()
      
      // Filter only staff users (those with departments)
      const staffUsers = (usersData.users || []).filter((u: User) => 
        u.department_id !== null && u.role?.name !== 'non_staff'
      )
      
      setDepartments(deptData.departments || [])
      setUsers(staffUsers)
    } catch (error) {
      console.error("Error fetching data:", error)
      toast({
        title: "Error",
        description: "Failed to load data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  async function assignHOD(departmentId: number, userId: string | null, deptName: string) {
    try {
      setSaving(departmentId)
      
      const response = await fetch(`/api/departments/${departmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hod_id: userId }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to assign HOD")
      }

      toast({
        title: "Success",
        description: userId 
          ? `HOD assigned to ${deptName}` 
          : `HOD removed from ${deptName}`,
      })

      // Refresh data
      await fetchData()
    } catch (error: any) {
      console.error("Error assigning HOD:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to assign HOD",
        variant: "destructive",
      })
    } finally {
      setSaving(null)
    }
  }

  function getUsersForDepartment(departmentId: number) {
    return users.filter(u => u.department_id === departmentId)
  }

  function isUserAlreadyHOD(userId: string) {
    return departments.some(d => d.hod_id === userId)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">HOD Assignment</h1>
        <p className="text-muted-foreground mt-1">Assign department heads to each department</p>
      </div>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Only staff users from each department can be assigned as HODs. Each user can be HOD of only one department.
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {departments.map((dept) => {
          const departmentUsers = getUsersForDepartment(dept.id)
          const currentHOD = dept.hod_id
          const isSaving = saving === dept.id

          return (
            <Card key={dept.id} className="relative">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-primary" />
                    <div>
                      <CardTitle className="text-lg">{dept.name}</CardTitle>
                      <CardDescription className="text-xs">{dept.description}</CardDescription>
                    </div>
                  </div>
                  {currentHOD && (
                    <Badge variant="default" className="text-xs">
                      <Check className="h-3 w-3 mr-1" />
                      Assigned
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Current HOD Display */}
                {currentHOD && dept.hod && (
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <User className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium">Current HOD</span>
                    </div>
                    <p className="text-sm font-semibold">{dept.hod.full_name}</p>
                    <p className="text-xs text-muted-foreground">{dept.hod.email}</p>
                  </div>
                )}

                {/* HOD Selection */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    {currentHOD ? "Change HOD" : "Assign HOD"}
                  </label>
                  
                  {departmentUsers.length === 0 ? (
                    <Alert variant="destructive">
                      <AlertDescription className="text-xs">
                        No staff members in this department
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <Select
                      value={currentHOD || "none"}
                      onValueChange={(value) => 
                        assignHOD(dept.id, value === "none" ? null : value, dept.name)
                      }
                      disabled={isSaving}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select HOD" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">
                          <div className="flex items-center gap-2">
                            <X className="h-4 w-4 text-muted-foreground" />
                            No HOD
                          </div>
                        </SelectItem>
                        {departmentUsers.map((user) => {
                          const isAlreadyHOD = isUserAlreadyHOD(user.id) && user.id !== currentHOD
                          return (
                            <SelectItem 
                              key={user.id} 
                              value={user.id}
                              disabled={isAlreadyHOD}
                            >
                              <div className="flex items-center gap-2">
                                <User className="h-4 w-4" />
                                <div>
                                  <div className="font-medium">{user.full_name}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {user.email}
                                    {isAlreadyHOD && " (Already HOD)"}
                                  </div>
                                </div>
                              </div>
                            </SelectItem>
                          )
                        })}
                      </SelectContent>
                    </Select>
                  )}

                  {isSaving && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </div>
                  )}
                </div>

                {/* Department Staff Count */}
                <div className="pt-2 border-t">
                  <p className="text-xs text-muted-foreground">
                    {departmentUsers.length} staff member{departmentUsers.length !== 1 ? 's' : ''} in department
                  </p>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {departments.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">No Departments Found</p>
            <p className="text-sm text-muted-foreground">
              Run the CLEAN-DEPARTMENTS.sql script to set up departments
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
