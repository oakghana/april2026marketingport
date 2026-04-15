"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Settings, Database, Shield, Activity, UserPlus } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import Link from "next/link"
import { Button } from "@/components/ui/button"

interface AdminStats {
  totalUsers: number
  activeUsers: number
  inactiveUsers: number
  totalRoles: number
}

interface RecentUser {
  id: string
  full_name: string
  email: string
  role: { display_name: string } | null
  created_at: string
}

export function AdminDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    totalRoles: 0,
  })
  const [recentUsers, setRecentUsers] = useState<RecentUser[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [usersRes, rolesRes] = await Promise.all([fetch("/api/users"), fetch("/api/roles")])

        if (usersRes.ok && rolesRes.ok) {
          const usersData = await usersRes.json()
          const rolesData = await rolesRes.json()

          const users = usersData.users || []
          const roles = rolesData.roles || []

          setStats({
            totalUsers: users.length,
            activeUsers: users.filter((u: any) => u.is_active).length,
            inactiveUsers: users.filter((u: any) => !u.is_active).length,
            totalRoles: roles.length,
          })

          // Get 5 most recent users
          const sortedUsers = [...users].sort(
            (a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
          )
          setRecentUsers(sortedUsers.slice(0, 5))
        }
      } catch (error) {
        console.error("[v0] Error fetching admin dashboard data:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardData()
  }, [])

  if (!user) {
    return null
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">System Administration</h1>
        <p className="text-muted-foreground">Manage users, configure settings, and monitor system health.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "..." : stats.totalUsers}</div>
            <p className="text-xs text-muted-foreground">All system users</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "..." : stats.activeUsers}</div>
            <p className="text-xs text-muted-foreground">Currently active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inactive Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "..." : stats.inactiveUsers}</div>
            <p className="text-xs text-muted-foreground">Deactivated accounts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">User Roles</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "..." : stats.totalRoles}</div>
            <p className="text-xs text-muted-foreground">Configured roles</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Button asChild variant="outline" className="h-auto flex-col items-start p-4 gap-2 bg-transparent">
              <Link href="/dashboard/admin/users">
                <Users className="h-5 w-5" />
                <div className="text-left">
                  <div className="font-semibold">Manage Users</div>
                  <div className="text-xs text-muted-foreground">View and edit users</div>
                </div>
              </Link>
            </Button>

            <Button asChild variant="outline" className="h-auto flex-col items-start p-4 gap-2 bg-transparent">
              <Link href="/dashboard/admin/users/create">
                <UserPlus className="h-5 w-5" />
                <div className="text-left">
                  <div className="font-semibold">Add New User</div>
                  <div className="text-xs text-muted-foreground">Create user account</div>
                </div>
              </Link>
            </Button>

            <Button asChild variant="outline" className="h-auto flex-col items-start p-4 gap-2 bg-transparent">
              <Link href="/dashboard/admin/settings">
                <Settings className="h-5 w-5" />
                <div className="text-left">
                  <div className="font-semibold">System Settings</div>
                  <div className="text-xs text-muted-foreground">SMTP & Twilio config</div>
                </div>
              </Link>
            </Button>

            <Button asChild variant="outline" className="h-auto flex-col items-start p-4 gap-2 bg-transparent">
              <Link href="/dashboard/admin/import-export">
                <Database className="h-5 w-5" />
                <div className="text-left">
                  <div className="font-semibold">Import Data</div>
                  <div className="text-xs text-muted-foreground">Bulk data operations</div>
                </div>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent Users */}
      <Card>
        <CardHeader>
          <CardTitle>Recently Added Users</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading users...</div>
          ) : recentUsers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No users found</div>
          ) : (
            <div className="space-y-4">
              {recentUsers.map((recentUser) => (
                <div key={recentUser.id} className="flex items-center justify-between border-b pb-3 last:border-0">
                  <div>
                    <p className="font-medium">{recentUser.full_name}</p>
                    <p className="text-sm text-muted-foreground">{recentUser.email}</p>
                  </div>
                  <span className="rounded-full px-3 py-1 text-xs font-medium bg-primary/10 text-primary">
                    {recentUser.role?.display_name || "No Role"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
