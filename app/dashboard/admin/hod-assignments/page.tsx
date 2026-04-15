"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { Users, Building2, MapPin, Loader2 } from "lucide-react"

interface User {
  id: string
  full_name: string
  email: string
  role: string
  department: string | null
  location: string | null
  hod_name: string | null
  marketing_manager_name: string | null
}

interface Department {
  id: number
  name: string
  hod_name: string | null
}

interface Location {
  id: number
  name: string
  marketing_manager_name: string | null
}

export default function HODAssignmentPage() {
  const [staff, setStaff] = useState<User[]>([])
  const [clients, setClients] = useState<User[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [hodUsers, setHodUsers] = useState<User[]>([])
  const [marketingUsers, setMarketingUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [staffRes, clientsRes, deptsRes, locsRes, hodsRes, marketingRes] = await Promise.all([
        fetch("/api/admin/hod-assignments/staff"),
        fetch("/api/admin/hod-assignments/clients"),
        fetch("/api/admin/hod-assignments/departments"),
        fetch("/api/admin/hod-assignments/locations"),
        fetch("/api/admin/hod-assignments/hods"),
        fetch("/api/admin/hod-assignments/marketing-managers"),
      ])

      if (staffRes.ok) setStaff(await staffRes.json())
      if (clientsRes.ok) setClients(await clientsRes.json())
      if (deptsRes.ok) setDepartments(await deptsRes.json())
      if (locsRes.ok) setLocations(await locsRes.json())
      if (hodsRes.ok) setHodUsers(await hodsRes.json())
      if (marketingRes.ok) setMarketingUsers(await marketingRes.json())
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load assignment data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const assignStaffToHOD = async (staffId: string, hodId: string) => {
    setSaving(staffId)
    try {
      const res = await fetch("/api/admin/hod-assignments/assign-hod", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staff_id: staffId, hod_id: hodId }),
      })

      if (res.ok) {
        toast({
          title: "Success",
          description: "Staff member assigned to HOD",
        })
        await fetchData()
      } else {
        throw new Error("Failed to assign")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to assign staff to HOD",
        variant: "destructive",
      })
    } finally {
      setSaving(null)
    }
  }

  const assignClientToMarketing = async (clientId: string, marketingManagerId: string) => {
    setSaving(clientId)
    try {
      const res = await fetch("/api/admin/hod-assignments/assign-marketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: clientId, marketing_manager_id: marketingManagerId }),
      })

      if (res.ok) {
        toast({
          title: "Success",
          description: "Client assigned to marketing manager",
        })
        await fetchData()
      } else {
        throw new Error("Failed to assign")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to assign client to marketing manager",
        variant: "destructive",
      })
    } finally {
      setSaving(null)
    }
  }

  const assignDepartmentHOD = async (deptId: number, hodId: string) => {
    setSaving(`dept-${deptId}`)
    try {
      const res = await fetch("/api/admin/hod-assignments/assign-department-hod", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ department_id: deptId, hod_id: hodId }),
      })

      if (res.ok) {
        toast({
          title: "Success",
          description: "Department HOD assigned",
        })
        await fetchData()
      } else {
        throw new Error("Failed to assign")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to assign department HOD",
        variant: "destructive",
      })
    } finally {
      setSaving(null)
    }
  }

  const assignLocationMarketing = async (locId: number, marketingManagerId: string) => {
    setSaving(`loc-${locId}`)
    try {
      const res = await fetch("/api/admin/hod-assignments/assign-location-marketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ location_id: locId, marketing_manager_id: marketingManagerId }),
      })

      if (res.ok) {
        toast({
          title: "Success",
          description: "Location marketing manager assigned",
        })
        await fetchData()
      } else {
        throw new Error("Failed to assign")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to assign location marketing manager",
        variant: "destructive",
      })
    } finally {
      setSaving(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">HOD & Marketing Assignments</h1>
        <p className="text-muted-foreground">
          Manage staff-to-HOD linkages and client-to-marketing assignments
        </p>
      </div>

      {/* Department HOD Assignments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Department HOD Assignments
          </CardTitle>
          <CardDescription>
            Assign a Head of Department (HOD) to each department
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {departments.map((dept) => (
              <div key={dept.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-semibold">{dept.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Current HOD: {dept.hod_name || "Not assigned"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    onValueChange={(hodId) => assignDepartmentHOD(dept.id, hodId)}
                    disabled={saving === `dept-${dept.id}`}
                  >
                    <SelectTrigger className="w-[250px]">
                      <SelectValue placeholder="Select HOD" />
                    </SelectTrigger>
                    <SelectContent>
                      {hodUsers.map((hod) => (
                        <SelectItem key={hod.id} value={hod.id}>
                          {hod.full_name} ({hod.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {saving === `dept-${dept.id}` && <Loader2 className="h-4 w-4 animate-spin" />}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Location Marketing Assignments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Location Marketing Manager Assignments
          </CardTitle>
          <CardDescription>
            Assign a marketing manager to each location. Clients at this location will be auto-assigned to this manager.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {locations.map((loc) => (
              <div key={loc.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-semibold">{loc.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Current Manager: {loc.marketing_manager_name || "Not assigned"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    onValueChange={(managerId) => assignLocationMarketing(loc.id, managerId)}
                    disabled={saving === `loc-${loc.id}`}
                  >
                    <SelectTrigger className="w-[250px]">
                      <SelectValue placeholder="Select Marketing Manager" />
                    </SelectTrigger>
                    <SelectContent>
                      {marketingUsers.map((mm) => (
                        <SelectItem key={mm.id} value={mm.id}>
                          {mm.full_name} - {mm.location} ({mm.role})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {saving === `loc-${loc.id}` && <Loader2 className="h-4 w-4 animate-spin" />}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Staff HOD Assignments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Staff → HOD Assignments
          </CardTitle>
          <CardDescription>
            Assign each staff member to their supervising HOD
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {staff.map((member) => (
              <div key={member.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-semibold">{member.full_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {member.role} • {member.department} • {member.location}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Current HOD: {member.hod_name || "Not assigned"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    onValueChange={(hodId) => assignStaffToHOD(member.id, hodId)}
                    disabled={saving === member.id}
                  >
                    <SelectTrigger className="w-[250px]">
                      <SelectValue placeholder="Select HOD" />
                    </SelectTrigger>
                    <SelectContent>
                      {hodUsers
                        .filter((hod) => hod.id !== member.id) // Can't be own HOD
                        .map((hod) => (
                          <SelectItem key={hod.id} value={hod.id}>
                            {hod.full_name} ({hod.role})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  {saving === member.id && <Loader2 className="h-4 w-4 animate-spin" />}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Client Marketing Assignments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Client → Marketing Manager Assignments
          </CardTitle>
          <CardDescription>
            Assign clients to marketing managers (auto-assigned based on location, but can be overridden)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {clients.map((client) => (
              <div key={client.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-semibold">{client.full_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {client.email} • {client.location}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Assigned to: {client.marketing_manager_name || "Not assigned"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    onValueChange={(managerId) => assignClientToMarketing(client.id, managerId)}
                    disabled={saving === client.id}
                  >
                    <SelectTrigger className="w-[250px]">
                      <SelectValue placeholder="Select Marketing Manager" />
                    </SelectTrigger>
                    <SelectContent>
                      {marketingUsers.map((mm) => (
                        <SelectItem key={mm.id} value={mm.id}>
                          {mm.full_name} - {mm.location}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {saving === client.id && <Loader2 className="h-4 w-4 animate-spin" />}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
