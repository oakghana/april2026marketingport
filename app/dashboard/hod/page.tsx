"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
  Users, 
  FileText, 
  CheckCircle, 
  Clock, 
  TrendingUp,
  AlertCircle,
  Calendar,
  Target
} from "lucide-react"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"

interface DashboardStats {
  totalStaff: number
  pendingApprovals: number
  approvedThisMonth: number
  departmentRequests: number
  staffRequests: number
  meetingsScheduled: number
  performanceScore: number
}

export default function HODDashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState<DashboardStats>({
    totalStaff: 0,
    pendingApprovals: 0,
    approvedThisMonth: 0,
    departmentRequests: 0,
    staffRequests: 0,
    meetingsScheduled: 0,
    performanceScore: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardStats()
  }, [])

  const fetchDashboardStats = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/hod/dashboard")
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error("Error fetching HOD dashboard stats:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Head of Department Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Welcome back, {user?.full_name}. Here's your department overview.
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Staff</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalStaff}</div>
            <p className="text-xs text-muted-foreground">Under your supervision</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
            <Clock className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingApprovals}</div>
            <p className="text-xs text-muted-foreground">Awaiting your review</p>
            {stats.pendingApprovals > 0 && (
              <Link href="/dashboard/hod/approvals">
                <Button variant="link" size="sm" className="px-0 mt-2">
                  Review Now →
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approved This Month</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.approvedThisMonth}</div>
            <p className="text-xs text-muted-foreground">Requests processed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Performance Score</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.performanceScore}%</div>
            <p className="text-xs text-muted-foreground">Department efficiency</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks and shortcuts</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Link href="/dashboard/hod/approvals">
            <Button variant="outline" className="w-full justify-start h-auto py-4" size="lg">
              <FileText className="mr-2 h-5 w-5" />
              <div className="text-left">
                <div className="font-semibold">Review Approvals</div>
                <div className="text-xs text-muted-foreground">Pending requests</div>
              </div>
            </Button>
          </Link>

          <Link href="/dashboard/hod/staff">
            <Button variant="outline" className="w-full justify-start h-auto py-4" size="lg">
              <Users className="mr-2 h-5 w-5" />
              <div className="text-left">
                <div className="font-semibold">Manage Staff</div>
                <div className="text-xs text-muted-foreground">View team members</div>
              </div>
            </Button>
          </Link>

          <Link href="/dashboard/hod/reports">
            <Button variant="outline" className="w-full justify-start h-auto py-4" size="lg">
              <Target className="mr-2 h-5 w-5" />
              <div className="text-left">
                <div className="font-semibold">View Reports</div>
                <div className="text-xs text-muted-foreground">Department analytics</div>
              </div>
            </Button>
          </Link>

          <Link href="/dashboard/meeting-requests">
            <Button variant="outline" className="w-full justify-start h-auto py-4" size="lg">
              <Calendar className="mr-2 h-5 w-5" />
              <div className="text-left">
                <div className="font-semibold">Meetings</div>
                <div className="text-xs text-muted-foreground">Schedule & manage</div>
              </div>
            </Button>
          </Link>

          <Link href="/dashboard/pest-requests">
            <Button variant="outline" className="w-full justify-start h-auto py-4" size="lg">
              <AlertCircle className="mr-2 h-5 w-5" />
              <div className="text-left">
                <div className="font-semibold">Pest Requests</div>
                <div className="text-xs text-muted-foreground">Review submissions</div>
              </div>
            </Button>
          </Link>

          <Link href="/dashboard/hod/performance">
            <Button variant="outline" className="w-full justify-start h-auto py-4" size="lg">
              <TrendingUp className="mr-2 h-5 w-5" />
              <div className="text-left">
                <div className="font-semibold">Performance</div>
                <div className="text-xs text-muted-foreground">Team metrics</div>
              </div>
            </Button>
          </Link>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Department Requests</CardTitle>
            <CardDescription>Recent submissions from your department</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Pest Control Requests</span>
                </div>
                <Badge variant="secondary">{stats.departmentRequests}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Meeting Requests</span>
                </div>
                <Badge variant="secondary">{stats.meetingsScheduled}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Staff Requests</span>
                </div>
                <Badge variant="secondary">{stats.staffRequests}</Badge>
              </div>
            </div>
            <Link href="/dashboard/hod/requests">
              <Button variant="outline" className="w-full mt-4">
                View All Requests
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Approval Status</CardTitle>
            <CardDescription>Overview of pending items</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.pendingApprovals === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">
                    All caught up! No pending approvals.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <div className="text-sm font-medium mb-1">Pest Control Requests</div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-orange-500" 
                          style={{ width: `${(stats.pendingApprovals / 10) * 100}%` }}
                        />
                      </div>
                    </div>
                    <Badge variant="outline">{stats.pendingApprovals}</Badge>
                  </div>
                  <Link href="/dashboard/hod/approvals">
                    <Button className="w-full">
                      Review Pending Approvals
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
