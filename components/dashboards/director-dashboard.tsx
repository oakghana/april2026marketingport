"use client"

import { useEffect, useState, useCallback, memo } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckCircle, XCircle, Clock, Briefcase, DollarSign, Users, TrendingUp } from "lucide-react"

interface DirectorStats {
  totalRequests: number
  pendingApprovals: number
  totalRevenue: number
  activeUsers: number
}

interface PestRequest {
  id: string
  request_number: string
  client_name: string
  service_types: string[]
  status: string
}

export function DirectorDashboard() {
  const [stats, setStats] = useState<DirectorStats>({
    totalRequests: 0,
    pendingApprovals: 0,
    totalRevenue: 0,
    activeUsers: 0,
  })
  const [pendingRequests, setPendingRequests] = useState<PestRequest[]>([])
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, requestsRes] = await Promise.all([
        fetch("/api/dashboard/director-stats"),
        fetch("/api/pest-requests?status=director_review"),
      ])

      if (statsRes.ok) {
        const statsData = await statsRes.json()
        setStats(statsData)
      }

      if (requestsRes.ok) {
        const requestsData = await requestsRes.json()
        setPendingRequests(requestsData.requests || [])
      }
    } catch (error) {
      console.error("Error fetching director dashboard data:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  if (loading) {
    return <div className="flex items-center justify-center p-8">Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Director Dashboard</h1>
        <p className="text-muted-foreground">Review and approve requests requiring executive oversight.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-amber-200 bg-amber-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approval</CardTitle>
            <Clock className="h-5 w-5 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">{stats.pendingApprovals}</div>
            <div className="flex gap-1 mt-2">
              <Badge variant="destructive" className="text-xs">
                Requires action
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Awaiting your executive review</p>
          </CardContent>
        </Card>

        <Link href="/dashboard/pest-requests">
          <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-primary">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
              <Briefcase className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.totalRequests}</div>
              <div className="flex gap-2 mt-2">
                <Badge variant="outline" className="text-xs">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Company-wide
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-2">All service requests</p>
            </CardContent>
          </Card>
        </Link>

        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue</CardTitle>
            <DollarSign className="h-5 w-5 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-emerald-600">₵{(stats.totalRevenue || 0).toLocaleString()}</div>
            <div className="flex gap-1 mt-2">
              <Badge variant="outline" className="text-xs border-emerald-300 text-emerald-700">
                Total invoiced
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Company revenue</p>
          </CardContent>
        </Card>

        <Link href="/dashboard/admin/users">
          <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-indigo-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Users</CardTitle>
              <Users className="h-5 w-5 text-indigo-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.activeUsers}</div>
              <div className="flex gap-2 mt-2">
                <Badge variant="secondary" className="text-xs bg-indigo-100 text-indigo-700">
                  System-wide
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-2">Platform users</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Requests Pending Your Approval</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {pendingRequests.map((request) => (
              <div key={request.id} className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <p className="font-medium">{request.client_name}</p>
                  <p className="text-sm text-muted-foreground">{request.request_number}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Services: {request.service_types?.join(", ") || "N/A"}
                  </p>
                </div>
                <span className="rounded-full bg-warning/10 px-3 py-1 text-xs font-medium text-warning">
                  Pending Review
                </span>
              </div>
            ))}
            {pendingRequests.length === 0 && (
              <p className="text-center text-sm text-muted-foreground">No pending approvals</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
