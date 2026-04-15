"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { format } from "date-fns"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/hooks/use-toast"
import {
  Activity,
  AlertTriangle,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  Loader2,
  Plane,
  Shield,
} from "lucide-react"

interface DashboardMetrics {
  requests: {
    total: number
    assigned: number
    pending: number
    inProgress: number
    completed: number
    staff: number
    client: number
    recent: number
  }
  estimates: {
    total: number
    pending: number
    approved: number
    rejected: number
    value: number
    recent: number
  }
  assignments: {
    total: number
    pest: number
    flight: number
    hotel: number
  }
  travel: {
    pendingFlights: number
    pendingHotels: number
    pendingCards: number
    pendingProtocols: number
    approvedFlights: number
    approvedHotels: number
    approvedCards: number
    approvedProtocols: number
    totalFlights: number
    totalHotels: number
    totalCards: number
    totalProtocols: number
  }
}

interface AssignedRequest {
  id: string
  request_number?: string
  client_name?: string
  custom_client_name?: string
  status?: string
  priority?: string
  created_at?: string
  requested_service_date?: string
  services?: Array<{
    id?: string
    custom_service_name?: string
    pest_service_types?: { service_name?: string }
    notes?: string | null
    quantity?: number | null
  }>
  location?: {
    name?: string
  }
  assigned_location?: {
    name?: string
  }
}

interface Props {
  user: any
}

export function HoMarketingStaffDashboard({ user }: Props) {
  const { toast } = useToast()
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [assignedRequests, setAssignedRequests] = useState<AssignedRequest[]>([])
  const [recentActivity, setRecentActivity] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    async function fetchData() {
      if (!user?.id) {
        setLoading(false)
        return
      }

      setLoading(true)

      try {
        const baseParams = new URLSearchParams({
          userId: user.id,
          userRole: user.role_name || "",
        })

        const [metricsRes, assignmentsRes] = await Promise.all([
          fetch(`/api/marketing/dashboard-metrics?${baseParams.toString()}`),
          fetch(
            `/api/pest-requests?${new URLSearchParams({
              userId: user.id,
              userRole: user.role_name || "",
              assignedOnly: "true",
            }).toString()}`,
          ),
        ])

        if (!isMounted) {
          return
        }

        if (metricsRes.ok) {
          const metricsData = await metricsRes.json()
          if (metricsData.success) {
            setMetrics(metricsData.metrics)
            setRecentActivity(metricsData.recentActivity || [])
          } else {
            console.warn("[HO Marketing Dashboard] Metrics load failed:", metricsData.error)
            // Set empty metrics instead of throwing
            setMetrics({
              requests: { total: 0, assigned: 0, pending: 0, inProgress: 0, completed: 0, staff: 0, client: 0, recent: 0 },
              estimates: { total: 0, pending: 0, approved: 0, rejected: 0, value: 0, recent: 0 },
              assignments: { total: 0, pest: 0, flight: 0, hotel: 0 },
              travel: { pendingFlights: 0, pendingHotels: 0, pendingCards: 0, pendingProtocols: 0, approvedFlights: 0, approvedHotels: 0, approvedCards: 0, approvedProtocols: 0, totalFlights: 0, totalHotels: 0, totalCards: 0, totalProtocols: 0 }
            })
          }
        } else {
          console.warn("[HO Marketing Dashboard] Metrics API error:", metricsRes.status)
          // Set empty metrics for better UX
          setMetrics({
            requests: { total: 0, assigned: 0, pending: 0, inProgress: 0, completed: 0, staff: 0, client: 0, recent: 0 },
            estimates: { total: 0, pending: 0, approved: 0, rejected: 0, value: 0, recent: 0 },
            assignments: { total: 0, pest: 0, flight: 0, hotel: 0 },
            travel: { pendingFlights: 0, pendingHotels: 0, pendingCards: 0, pendingProtocols: 0, approvedFlights: 0, approvedHotels: 0, approvedCards: 0, approvedProtocols: 0, totalFlights: 0, totalHotels: 0, totalCards: 0, totalProtocols: 0 }
          })
        }

        if (assignmentsRes.ok) {
          const assignmentsData = await assignmentsRes.json()
          if (assignmentsData.success) {
            setAssignedRequests(assignmentsData.data || [])
          } else {
            throw new Error(assignmentsData.error || "Failed to load assignments")
          }
        } else {
          const errorPayload = await assignmentsRes.json().catch(() => ({}))
          throw new Error(errorPayload?.error || "Failed to load assignments")
        }
      } catch (error: any) {
        console.error("[HO Marketing Dashboard]", error)
        toast({
          title: "Dashboard Error",
          description: error.message || "Unable to load your assignments",
          variant: "destructive",
        })
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchData()

    return () => {
      isMounted = false
    }
  }, [toast, user?.id, user?.role_name])

  const statusBuckets = useMemo(() => {
    const bucket = {
      awaiting: 0,
      inProgress: 0,
      completed: 0,
    }

    assignedRequests.forEach((request) => {
      const status = (request.status || "").toLowerCase()
      if (["pending", "hod-approved", "queued"].includes(status)) {
        bucket.awaiting += 1
      } else if (["assigned", "in_progress", "estimate_draft"].includes(status)) {
        bucket.inProgress += 1
      } else if (["completed", "payment_completed"].includes(status)) {
        bucket.completed += 1
      }
    })

    return bucket
  }, [assignedRequests])

  const progressPercent = useMemo(() => {
    const total = metrics?.requests.assigned || assignedRequests.length || 0
    if (!total) {
      return 0
    }
    const completed = metrics?.requests.completed || statusBuckets.completed || 0
    return Math.min(100, Math.round((completed / total) * 100))
  }, [assignedRequests.length, metrics?.requests.assigned, metrics?.requests.completed, statusBuckets.completed])

  const attentionItems = useMemo(() => {
    return assignedRequests
      .filter((request) => {
        const status = (request.status || "").toLowerCase()
        return ["pending", "hod-approved", "estimate_requested"].includes(status)
      })
      .slice(0, 3)
  }, [assignedRequests])

  const upcomingDeadlines = useMemo(() => {
    return assignedRequests
      .filter((request) => request.requested_service_date)
      .sort((a, b) => {
        return new Date(a.requested_service_date as string).getTime() - new Date(b.requested_service_date as string).getTime()
      })
      .slice(0, 3)
  }, [assignedRequests])

  const getServiceNames = (request: AssignedRequest) => {
    if (!Array.isArray(request.services)) {
      return []
    }

    return request.services
      .map((service) => service?.pest_service_types?.service_name || service?.custom_service_name || null)
      .filter(Boolean) as string[]
  }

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
        <h1 className="text-3xl font-bold tracking-tight">Head Office Marketing Staff</h1>
        <p className="text-muted-foreground mt-1">
          Focus on the requests assigned to you by the Head Office Marketing module heads and keep work moving.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">My Active Assignments</CardTitle>
            <Briefcase className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{assignedRequests.length}</div>
            <p className="text-xs text-muted-foreground">Requests currently allocated to you</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ready for Action</CardTitle>
            <ClipboardList className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{statusBuckets.awaiting}</div>
            <p className="text-xs text-muted-foreground">Awaiting estimate prep or first response</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{statusBuckets.inProgress}</div>
            <p className="text-xs text-muted-foreground">Assignments currently being worked on</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed (All Time)</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{statusBuckets.completed}</div>
            <p className="text-xs text-muted-foreground">Assignments closed after your work</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>My Current Assignments</CardTitle>
            <CardDescription>Requests assigned to you by the module heads</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {assignedRequests.length === 0 ? (
              <div className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                No assignments yet. Once a module head assigns you, the request will appear here.
              </div>
            ) : (
              assignedRequests.slice(0, 6).map((request) => {
                const serviceNames = getServiceNames(request)
                const status = (request.status || "pending").replace(/_/g, " ")

                return (
                  <div key={request.id} className="rounded-xl border p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold">
                          {request.request_number || request.id}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {request.custom_client_name || request.client_name || "Client pending"}
                        </p>
                      </div>
                      <Badge variant="outline" className="capitalize">
                        {status}
                      </Badge>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      {request.location?.name || request.assigned_location?.name ? (
                        <span>
                          📍 {request.location?.name || request.assigned_location?.name}
                        </span>
                      ) : null}
                      {request.requested_service_date && (
                        <span>
                          <CalendarDays className="mr-1 inline h-3 w-3" />
                          {format(new Date(request.requested_service_date), "MMM dd, yyyy")}
                        </span>
                      )}
                    </div>

                    {serviceNames.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {serviceNames.slice(0, 4).map((service) => (
                          <Badge key={service} variant="secondary" className="bg-muted">
                            {service}
                          </Badge>
                        ))}
                        {serviceNames.length > 4 && (
                          <Badge variant="outline">+{serviceNames.length - 4}</Badge>
                        )}
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/dashboard/pest-requests/${request.id}`}>
                          View details
                        </Link>
                      </Button>
                      <Button asChild size="sm">
                        <Link href={`/dashboard/estimates/generate?pestRequestId=${request.id}`}>
                          Open estimate workspace
                        </Link>
                      </Button>
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>My Progress</CardTitle>
            <CardDescription>Completion rate for assigned work</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm font-medium">
                <span>{progressPercent}% complete</span>
                <span>
                  {metrics?.requests.completed || statusBuckets.completed}/{metrics?.requests.assigned || assignedRequests.length || 1}
                </span>
              </div>
              <Progress value={progressPercent} className="mt-2" />
            </div>

            <div className="space-y-3">
              <div className="rounded-lg border p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Pending Estimates</span>
                  <span className="font-semibold">{metrics?.estimates.pending ?? 0}</span>
                </div>
              </div>
              <div className="rounded-lg border p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Approved Estimates</span>
                  <span className="font-semibold">{metrics?.estimates.approved ?? 0}</span>
                </div>
              </div>
              <div className="rounded-lg border p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Pending Flights/Hotels</span>
                  <span className="font-semibold">
                    {(metrics?.travel.pendingFlights ?? 0) + (metrics?.travel.pendingHotels ?? 0)}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
              <p className="font-medium">Reminder</p>
              <p className="text-muted-foreground">
                Update the request status after every major step so management can see your progress in real time.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Needs Attention</CardTitle>
            <CardDescription>Requests waiting on your next action</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {attentionItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">All caught up! No pending actions.</p>
            ) : (
              attentionItems.map((request) => (
                <div key={request.id} className="rounded-lg border border-amber-200 bg-amber-50/40 p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{request.request_number || request.id}</p>
                      <p className="text-xs text-muted-foreground">
                        {request.custom_client_name || request.client_name}
                      </p>
                    </div>
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Last updated on {format(new Date(request.created_at || new Date()), "MMM dd, yyyy")}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Service Dates</CardTitle>
            <CardDescription>Keep clients informed ahead of time</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {upcomingDeadlines.length === 0 ? (
              <p className="text-sm text-muted-foreground">No scheduled service dates yet.</p>
            ) : (
              upcomingDeadlines.map((request) => (
                <div key={request.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="font-medium">{request.custom_client_name || request.client_name}</p>
                    <p className="text-xs text-muted-foreground">{request.request_number || request.id}</p>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {format(new Date(request.requested_service_date as string), "MMM dd")}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Latest Activity</CardTitle>
            <CardDescription>Recently submitted requests in your queue</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentActivity.length === 0 ? (
              <p className="text-sm text-muted-foreground">No new activity logged this week.</p>
            ) : (
              recentActivity.slice(0, 4).map((activity: any) => (
                <div key={activity.id} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{activity.client_name || activity.request_number}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(activity.created_at), "MMM dd, yyyy")}
                      </p>
                    </div>
                    <Activity className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Status: {(activity.status || "pending").replace(/_/g, " ")}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Marketing Services Overview</CardTitle>
          <CardDescription>All marketing service requests across the organization</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Link href="/dashboard/flight-requests">
            <div className="rounded-lg border p-4 cursor-pointer transition-all hover:shadow-lg hover:border-sky-300">
              <div className="flex items-center justify-between text-sm font-medium">
                <span>Flights</span>
                <Plane className="h-4 w-4 text-sky-500" />
              </div>
              <p className="mt-2 text-2xl font-bold">{metrics?.travel.totalFlights ?? 0}</p>
              <div className="flex gap-2 mt-2">
                {(metrics?.travel.pendingFlights ?? 0) > 0 && (
                  <Badge variant="destructive" className="text-xs">
                    {metrics?.travel.pendingFlights} pending
                  </Badge>
                )}
                {(metrics?.travel.approvedFlights ?? 0) > 0 && (
                  <Badge variant="outline" className="text-xs border-green-300 text-green-700">
                    {metrics?.travel.approvedFlights} approved
                  </Badge>
                )}
              </div>
            </div>
          </Link>
          <Link href="/dashboard/hotel-requests">
            <div className="rounded-lg border p-4 cursor-pointer transition-all hover:shadow-lg hover:border-rose-300">
              <div className="flex items-center justify-between text-sm font-medium">
                <span>Hotels</span>
                <Plane className="h-4 w-4 rotate-90 text-rose-500" />
              </div>
              <p className="mt-2 text-2xl font-bold">{metrics?.travel.totalHotels ?? 0}</p>
              <div className="flex gap-2 mt-2">
                {(metrics?.travel.pendingHotels ?? 0) > 0 && (
                  <Badge variant="destructive" className="text-xs">
                    {metrics?.travel.pendingHotels} pending
                  </Badge>
                )}
                {(metrics?.travel.approvedHotels ?? 0) > 0 && (
                  <Badge variant="outline" className="text-xs border-green-300 text-green-700">
                    {metrics?.travel.approvedHotels} approved
                  </Badge>
                )}
              </div>
            </div>
          </Link>
          <Link href="/dashboard/card-requests">
            <div className="rounded-lg border p-4 cursor-pointer transition-all hover:shadow-lg hover:border-amber-300">
              <div className="flex items-center justify-between text-sm font-medium">
                <span>Cards</span>
                <ClipboardList className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-bold">{metrics?.travel.totalCards ?? 0}</p>
              <div className="flex gap-2 mt-2">
                {(metrics?.travel.pendingCards ?? 0) > 0 && (
                  <Badge variant="destructive" className="text-xs">
                    {metrics?.travel.pendingCards} pending
                  </Badge>
                )}
                {(metrics?.travel.approvedCards ?? 0) > 0 && (
                  <Badge variant="outline" className="text-xs border-green-300 text-green-700">
                    {metrics?.travel.approvedCards} approved
                  </Badge>
                )}
              </div>
            </div>
          </Link>
          <Link href="/dashboard/marketing/protocol">
            <div className="rounded-lg border p-4 cursor-pointer transition-all hover:shadow-lg hover:border-indigo-300">
              <div className="flex items-center justify-between text-sm font-medium">
                <span>Protocol</span>
                <Shield className="h-4 w-4 text-indigo-500" />
              </div>
              <p className="mt-2 text-2xl font-bold">{metrics?.travel.totalProtocols ?? 0}</p>
              <div className="flex gap-2 mt-2">
                {(metrics?.travel.pendingProtocols ?? 0) > 0 && (
                  <Badge variant="destructive" className="text-xs">
                    {metrics?.travel.pendingProtocols} pending
                  </Badge>
                )}
                {(metrics?.travel.approvedProtocols ?? 0) > 0 && (
                  <Badge variant="outline" className="text-xs border-green-300 text-green-700">
                    {metrics?.travel.approvedProtocols} approved
                  </Badge>
                )}
              </div>
            </div>
          </Link>
          <Link href="/dashboard/estimates">
            <div className="rounded-lg border p-4 cursor-pointer transition-all hover:shadow-lg hover:border-purple-300">
              <div className="flex items-center justify-between text-sm font-medium">
                <span>Estimates</span>
                <ClipboardList className="h-4 w-4 text-purple-500" />
              </div>
              <p className="mt-2 text-2xl font-bold">{metrics?.estimates.total ?? 0}</p>
              <div className="flex gap-2 mt-2">
                {(metrics?.estimates.pending ?? 0) > 0 && (
                  <Badge variant="destructive" className="text-xs">
                    {metrics?.estimates.pending} pending
                  </Badge>
                )}
                {(metrics?.estimates.approved ?? 0) > 0 && (
                  <Badge variant="outline" className="text-xs border-green-300 text-green-700">
                    {metrics?.estimates.approved} approved
                  </Badge>
                )}
              </div>
            </div>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
