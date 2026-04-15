"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FileText, Clock, CheckCircle, XCircle, Briefcase, AlertCircle, TrendingUp } from "lucide-react"

interface StaffStats {
  myRequests: number
  pendingRequests: number
  approvedRequests: number
}

interface PestRequest {
  id: string
  request_number: string
  client_name: string
  status: string
  created_at: string
}

export function StaffDashboard({ user }: { user: any }) {
  const [stats, setStats] = useState<StaffStats>({
    myRequests: 0,
    pendingRequests: 0,
    approvedRequests: 0,
  })
  const [recentRequests, setRecentRequests] = useState<PestRequest[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      try {
        const [statsRes, requestsRes] = await Promise.all([
          fetch("/api/dashboard/staff-stats"),
          fetch("/api/pest-requests?limit=5"),
        ])

        if (statsRes.ok) {
          const statsData = await statsRes.json()
          setStats(statsData)
        }

        if (requestsRes.ok) {
          const requestsData = await requestsRes.json()
          setRecentRequests(requestsData.requests || [])
        }
      } catch (error) {
        console.error("Error fetching staff dashboard data:", error)
      } finally {
        setLoading(false)
      }
    }

    if (user) {
      fetchData()
    }
  }, [user])

  if (loading) {
    return <div className="flex items-center justify-center p-8">Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Staff Dashboard</h1>
        <p className="text-muted-foreground">Submit and track your service requests.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Link href="/dashboard/pest-requests">
          <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-primary">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">My Requests</CardTitle>
              <Briefcase className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.myRequests}</div>
              <div className="flex gap-2 mt-2">
                <Badge variant="outline" className="text-xs">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  All time
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-2">Total submitted requests</p>
            </CardContent>
          </Card>
        </Link>

        <Card className="border-amber-200 bg-amber-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
            <Clock className="h-5 w-5 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">{stats.pendingRequests}</div>
            <div className="flex gap-1 mt-2">
              <Badge variant="outline" className="text-xs border-amber-300 text-amber-700">
                <AlertCircle className="h-3 w-3 mr-1" />
                Awaiting approval
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Under HOD/Director review</p>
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
                In progress
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Approved and active</p>
          </CardContent>
        </Card>

        <Card className="border-red-200 bg-red-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rejected</CardTitle>
            <XCircle className="h-5 w-5 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">
              {stats.myRequests - stats.pendingRequests - stats.approvedRequests}
            </div>
            <div className="flex gap-1 mt-2">
              <Badge variant="destructive" className="text-xs">
                Declined
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Requests not approved</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>My Recent Requests</CardTitle>
            <CardDescription>Track your latest service requests and their status</CardDescription>
          </div>
          <Link href="/dashboard/pest-requests">
            <Button variant="outline" size="sm">
              View All
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentRequests.map((request) => (
              <div key={request.id} className="rounded-lg border p-4 transition-all hover:border-primary hover:shadow-md">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <p className="font-semibold">{request.client_name}</p>
                    <p className="text-sm text-muted-foreground mt-1">Request: {request.request_number}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Submitted: {new Date(request.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge
                    variant={
                      request.status === "approved" || request.status === "completed"
                        ? "default"
                        : request.status === "rejected"
                          ? "destructive"
                          : "secondary"
                    }
                  >
                    {request.status.replace("_", " ")}
                  </Badge>
                </div>
                <div className="mt-3">
                  <Link href={`/dashboard/pest-requests/${request.id}`}>
                    <Button variant="outline" size="sm" className="w-full">
                      View Details
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
            {recentRequests.length === 0 && (
              <div className="text-center py-8">
                <Briefcase className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-sm text-muted-foreground mb-4">No requests yet</p>
                <Link href="/dashboard/requests/new?type=pest-control">
                  <Button>Create New Request</Button>
                </Link>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
