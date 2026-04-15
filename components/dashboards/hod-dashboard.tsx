"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckCircle, XCircle, Clock, Loader2, Briefcase, Users, AlertCircle, TrendingUp } from "lucide-react"

interface DashboardStats {
  pendingHODApproval: number
  approvedRequests: number
  rejectedRequests: number
  pendingRequests: any[]
}

export function HODDashboard({ user }: { user: any }) {
  const [stats, setStats] = useState<DashboardStats>({
    pendingHODApproval: 0,
    approvedRequests: 0,
    rejectedRequests: 0,
    pendingRequests: [],
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchStats() {
      try {
        const response = await fetch("/api/pest-requests")
        const data = await response.json()
        const requests = data.requests || []

        setStats({
          pendingHODApproval: requests.filter((r: any) => r.request_status === "hod_review").length,
          approvedRequests: requests.filter((r: any) => r.hod_approved_by).length,
          rejectedRequests: requests.filter((r: any) => r.request_status === "rejected").length,
          pendingRequests: requests.filter((r: any) => r.request_status === "hod_review").slice(0, 5),
        })
      } catch (error) {
        console.error("[v0] Error fetching HOD stats:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">HOD Dashboard</h1>
        <p className="text-muted-foreground">Manage department requests and first-level approvals.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-amber-200 bg-amber-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approval</CardTitle>
            <AlertCircle className="h-5 w-5 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">{stats.pendingHODApproval}</div>
            <div className="flex gap-1 mt-2">
              <Badge variant="destructive" className="text-xs">
                <Clock className="h-3 w-3 mr-1" />
                Action required
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Awaiting your department review</p>
          </CardContent>
        </Card>

        <Card className="border-green-200 bg-green-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approved</CardTitle>
            <CheckCircle className="h-5 w-5 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{stats.approvedRequests}</div>
            <div className="flex gap-1 mt-2">
              <Badge variant="outline" className="text-xs border-green-300 text-green-700">
                <CheckCircle className="h-3 w-3 mr-1" />
                By you
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Total approved requests</p>
          </CardContent>
        </Card>

        <Card className="border-red-200 bg-red-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rejected</CardTitle>
            <XCircle className="h-5 w-5 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">{stats.rejectedRequests}</div>
            <div className="flex gap-1 mt-2">
              <Badge variant="destructive" className="text-xs">
                Declined
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Not approved</p>
          </CardContent>
        </Card>

        <Link href="/dashboard/pest-requests">
          <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-primary">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">All Requests</CardTitle>
              <Briefcase className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.approvedRequests + stats.pendingHODApproval + stats.rejectedRequests}</div>
              <div className="flex gap-2 mt-2">
                <Badge variant="outline" className="text-xs">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Total
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-2">Department requests</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Requests Pending Your Approval</CardTitle>
            <CardDescription>First-level department approvals for service requests</CardDescription>
          </div>
          <Link href="/dashboard/pest-requests">
            <Button variant="outline" size="sm">
              View All
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {stats.pendingRequests.map((request) => (
              <div key={request.id} className="rounded-lg border p-4 transition-all hover:border-amber-300 hover:shadow-md">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <p className="font-semibold">{request.client_name}</p>
                    <p className="text-sm text-muted-foreground mt-1">{request.request_number}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Submitted by staff member for department approval
                    </p>
                  </div>
                  <Badge variant="destructive">
                    Pending Review
                  </Badge>
                </div>
                <div className="mt-3">
                  <Link href={`/dashboard/pest-requests/${request.id}`}>
                    <Button variant="outline" size="sm" className="w-full">
                      Review & Approve
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
            {stats.pendingRequests.length === 0 && (
              <div className="text-center py-8">
                <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
                <p className="text-sm font-medium">All caught up!</p>
                <p className="text-xs text-muted-foreground mt-1">No requests awaiting your approval</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
