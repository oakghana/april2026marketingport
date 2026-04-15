"use client"

import { useEffect, useState, useMemo, useCallback, memo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  Briefcase, 
  Clock, 
  CheckCircle, 
  Loader2, 
  Plane, 
  Hotel, 
  Play, 
  FileText, 
  Users, 
  TrendingUp, 
  DollarSign, 
  AlertCircle, 
  CalendarCheck,
  BarChart3,
  Clipboard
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
    pendingProtocols?: number
    approvedFlights: number
    approvedHotels: number
    approvedCards: number
    approvedProtocols?: number
    totalFlights?: number
    totalHotels?: number
    totalCards?: number
    totalProtocols?: number
  }
}

interface DashboardStats {
  assignedRequests: number
  inProgressRequests: number
  completedRequests: number
  recentRequests: any[]
  pendingFlights: number
  pendingHotels: number
  metrics?: DashboardMetrics
}

export function MarketingDashboard({ user }: { user: any }) {
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats>({
    assignedRequests: 0,
    inProgressRequests: 0,
    completedRequests: 0,
    recentRequests: [],
    pendingFlights: 0,
    pendingHotels: 0,
  })
  const [loading, setLoading] = useState(true)

  // ALL HOOKS MUST BE CALLED BEFORE ANY CONDITIONAL RETURNS
  const handleStartWork = useCallback((requestId: string) => {
    // Jump straight to Generate Estimate screen so line items auto-populate from request services
    router.push(`/dashboard/estimates/generate?pestRequestId=${requestId}`)
  }, [router])

  const isRegionalMarketing = useMemo(() => 
    user?.role_name?.includes("regional-marketing"), 
    [user?.role_name]
  )
  
  const isHeadOffice = useMemo(() => 
    user?.role_name?.includes("head-office") || user?.role_name?.includes("marketing-head"),
    [user?.role_name]
  )

  const fetchStats = useCallback(async () => {
    if (!user?.id) {
      console.log("[v0] MarketingDashboard: User not available yet")
      setLoading(false)
      return
    }

    try {
      console.log("[v0] MarketingDashboard: Fetching stats for user:", user.id)

      // Fetch comprehensive dashboard metrics
      const metricsResponse = await fetch(
        `/api/marketing/dashboard-metrics?userId=${user.id}&userRole=${encodeURIComponent(user.role_name || "")}`
      )

        if (metricsResponse.ok) {
          const metricsData = await metricsResponse.json()
          console.log("[v0] MarketingDashboard: API Response:", metricsData)
          
          if (metricsData.success && metricsData.metrics) {
            const m = metricsData.metrics
            console.log("[v0] MarketingDashboard: Metrics received:", {
              totalRequests: m.requests.total,
              pendingFlights: m.travel.pendingFlights,
              totalCards: m.travel.totalCards,
              totalFlights: m.travel.totalFlights,
              totalHotels: m.travel.totalHotels
            })

            setStats({
              assignedRequests: m.requests.assigned,
              inProgressRequests: m.requests.inProgress,
              completedRequests: m.requests.completed,
              recentRequests: metricsData.recentActivity || [],
              pendingFlights: m.travel.pendingFlights,
              pendingHotels: m.travel.pendingHotels,
              metrics: m,
            })
            console.log("[v0] MarketingDashboard: Stats updated successfully")
          } else {
            console.error("[v0] MarketingDashboard: Invalid API response format", metricsData)
          }
        } else {
          console.error("[v0] MarketingDashboard: API request failed with status:", metricsResponse.status)
          // Fallback to old method if new API fails
          const [pestResponse, flightsResponse, hotelsResponse] = await Promise.all([
            fetch("/api/pest-requests"),
            fetch("/api/flight-requests"),
            fetch("/api/hotel-requests"),
          ])

          const pestData = await pestResponse.json()
          const flightsData = await flightsResponse.json()
          const hotelsData = await hotelsResponse.json()

          const requests = pestData.data || []
          const flights = flightsData.data || []
          const hotels = hotelsData.data || []

          // Filter requests assigned to current user that are still actively being worked on
          const userRequests = requests.filter((r: any) => r.assigned_to === user.id)
          
          // Only count requests that haven't moved to accounts/payment stages
          const activelyAssigned = userRequests.filter((r: any) => 
            !["estimate_approved", "invoice_generated", "invoice_sent", "payment_partial", "payment_completed", "completed"].includes(r.status)
          )

          setStats({
            assignedRequests: activelyAssigned.length,
            inProgressRequests: userRequests.filter((r: any) => 
              r.status === "in_progress" || r.status === "assigned"
            ).length,
            completedRequests: userRequests.filter((r: any) => 
              r.status === "completed" || r.status === "payment_completed"
            ).length,
            recentRequests: userRequests.slice(0, 5),
            pendingFlights: flights.filter((f: any) => f.status === "pending").length,
            pendingHotels: hotels.filter((h: any) => h.status === "pending").length,
          })
        }
      } catch (error) {
        console.error("[v0] Error fetching marketing stats:", error)
      } finally {
        setLoading(false)
      }
  }, [user?.id, user?.role_name])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  if (!user) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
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
        <h1 className="text-3xl font-bold tracking-tight">
          {isRegionalMarketing ? "Regional Marketing Dashboard" : "Marketing Dashboard"}
        </h1>
        <p className="text-muted-foreground">
          {isRegionalMarketing 
            ? "Monitor your location's requests, generate estimates, and track performance" 
            : "Monitor your marketing activities, assignments, and performance metrics"}
        </p>
      </div>

      {/* Quick Actions for Regional Marketing */}
      {isRegionalMarketing && (
        <div className="grid gap-4 md:grid-cols-3">
          <Link href="/dashboard/pest-requests">
            <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-primary">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-primary" />
                  View Requests
                  {stats.metrics && stats.metrics.requests.pending > 0 && (
                    <Badge variant="destructive" className="ml-auto">{stats.metrics.requests.pending}</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Access all pest control requests from your location</p>
                {stats.metrics && (
                  <div className="flex gap-2 mt-3">
                    <Badge variant="outline" className="text-xs">{stats.metrics.requests.total} total</Badge>
                    {stats.metrics.requests.inProgress > 0 && (
                      <Badge variant="secondary" className="text-xs bg-orange-100 text-orange-700">
                        {stats.metrics.requests.inProgress} active
                      </Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </Link>

          <Link href="/dashboard/estimates/create">
            <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-primary">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Create Estimate
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Generate JCR estimates for approved requests</p>
                {stats.metrics && (
                  <div className="flex gap-2 mt-3">
                    <Badge variant="outline" className="text-xs">{stats.metrics.estimates.total} created</Badge>
                    {stats.metrics.estimates.pending > 0 && (
                      <Badge variant="secondary" className="text-xs bg-amber-100 text-amber-700">
                        {stats.metrics.estimates.pending} pending
                      </Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </Link>

          <Link href="/dashboard/estimates">
            <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-primary">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  My Estimates
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">View and manage all your generated estimates</p>
                {stats.metrics && stats.metrics.estimates.value > 0 && (
                  <div className="flex gap-2 mt-3">
                    <Badge variant="default" className="text-xs bg-emerald-600">
                      ₵{(stats.metrics.estimates.value / 1000).toFixed(1)}K value
                    </Badge>
                  </div>
                )}
              </CardContent>
            </Card>
          </Link>
        </div>
      )}

      {/* Quick Actions for Head Office Marketing */}
      {isHeadOffice && (
        <div className="grid gap-4 md:grid-cols-5">
          <Link href="/dashboard/pest-requests">
            <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-primary">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-primary" />
                  Pest Requests
                  {stats.metrics && stats.metrics.requests.pending > 0 && (
                    <Badge variant="destructive" className="ml-auto text-xs">{stats.metrics.requests.pending}</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.metrics?.requests.total || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">Total pest requests</p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/dashboard/flight-requests">
            <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-sky-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Plane className="h-4 w-4 text-sky-500" />
                  Flights
                  {stats.metrics && stats.metrics.travel.pendingFlights > 0 && (
                    <Badge variant="destructive" className="ml-auto text-xs">{stats.metrics.travel.pendingFlights}</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.metrics?.travel.totalFlights || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.metrics?.travel.pendingFlights || 0} pending
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/dashboard/hotel-requests">
            <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-rose-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Hotel className="h-4 w-4 text-rose-500" />
                  Hotels
                  {stats.metrics && stats.metrics.travel.pendingHotels > 0 && (
                    <Badge variant="destructive" className="ml-auto text-xs">{stats.metrics.travel.pendingHotels}</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.metrics?.travel.totalHotels || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.metrics?.travel.pendingHotels || 0} pending
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/dashboard/card-requests">
            <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-amber-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Clipboard className="h-4 w-4 text-amber-500" />
                  Cards
                  {stats.metrics && stats.metrics.travel.pendingCards > 0 && (
                    <Badge variant="destructive" className="ml-auto text-xs">{stats.metrics.travel.pendingCards}</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.metrics?.travel.totalCards || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.metrics?.travel.pendingCards || 0} pending
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/dashboard/marketing/protocol">
            <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-indigo-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Users className="h-4 w-4 text-indigo-500" />
                  Protocol
                  {stats.metrics && (stats.metrics.travel.pendingProtocols || 0) > 0 && (
                    <Badge variant="destructive" className="ml-auto text-xs">{stats.metrics.travel.pendingProtocols}</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.metrics?.travel.totalProtocols || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.metrics?.travel.pendingProtocols || 0} pending
                </p>
              </CardContent>
            </Card>
          </Link>
        </div>
      )}

      {/* Primary Metrics - Request Status */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Link href="/dashboard/pest-requests" className="block">
          <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-primary">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {isRegionalMarketing ? "Location Requests" : "Total Requests"}
              </CardTitle>
              <Briefcase className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.metrics?.requests.total || stats.assignedRequests}</div>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="secondary" className="text-xs">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  {stats.metrics?.requests.recent || 0} this week
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {isRegionalMarketing ? "All requests from your location" : "Click to view all requests"}
              </p>
            </CardContent>
          </Card>
        </Link>

        <Card className="border-orange-200 bg-orange-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {isRegionalMarketing ? "Ready to Process" : "In Progress"}
            </CardTitle>
            <Clock className="h-5 w-5 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600">
              {isRegionalMarketing 
                ? (stats.metrics?.requests.pending || 0) + (stats.metrics?.requests.inProgress || 0)
                : (stats.metrics?.requests.inProgress || stats.inProgressRequests)}
            </div>
            <div className="flex gap-1 mt-2">
              <Badge variant="outline" className="text-xs border-orange-300 text-orange-700">
                {isRegionalMarketing ? "Can Generate Estimate" : "Active Work"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {isRegionalMarketing ? "Available for estimate generation" : "Currently being worked on"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-green-200 bg-green-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-5 w-5 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{stats.metrics?.requests.completed || stats.completedRequests}</div>
            <div className="flex gap-1 mt-2">
              <Badge variant="outline" className="text-xs border-green-300 text-green-700">
                <CalendarCheck className="h-3 w-3 mr-1" />
                Finished
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Successfully delivered</p>
          </CardContent>
        </Card>

        <Card className="border-amber-200 bg-amber-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {isRegionalMarketing ? "Awaiting Estimate" : "Pending"}
            </CardTitle>
            <AlertCircle className="h-5 w-5 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">{stats.metrics?.requests.pending || 0}</div>
            <div className="flex gap-1 mt-2">
              <Badge variant="outline" className="text-xs border-amber-300 text-amber-700">
                {isRegionalMarketing ? "Action Required" : "Needs Attention"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {isRegionalMarketing ? "Requests need estimates" : "Awaiting assignment"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Metrics - Estimates & Value */}
      {stats.metrics && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Link href="/dashboard/estimates" className="block">
            <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-purple-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {isRegionalMarketing ? "My Estimates" : "Total Estimates"}
                </CardTitle>
                <FileText className="h-5 w-5 text-purple-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.metrics.estimates.total}</div>
                <div className="flex gap-1 mt-2">
                  <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-700">
                    {stats.metrics.estimates.recent} this week
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {isRegionalMarketing ? "JCR estimates generated" : "Estimates generated"}
                </p>
              </CardContent>
            </Card>
          </Link>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {isRegionalMarketing ? "Location Revenue" : "Estimate Value"}
              </CardTitle>
              <DollarSign className="h-5 w-5 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-emerald-600">
                ₵{stats.metrics.estimates.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="flex gap-1 mt-2">
                <Badge variant="outline" className="text-xs border-emerald-300 text-emerald-700">
                  {isRegionalMarketing ? "Total JCR Value" : "Total Value"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {isRegionalMarketing ? "Sum of all JCR estimates" : "Sum of all estimates"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {isRegionalMarketing ? "Sent to Accounts" : "Approved Estimates"}
              </CardTitle>
              <CheckCircle className="h-5 w-5 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{stats.metrics.estimates.approved}</div>
              <div className="flex gap-1 mt-2">
                <Badge variant="outline" className="text-xs border-green-300 text-green-700">
                  {stats.metrics.estimates.pending} pending
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {isRegionalMarketing ? "Approved and forwarded" : "Approved for invoicing"}
              </p>
            </CardContent>
          </Card>

          {!isRegionalMarketing && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">My Assignments</CardTitle>
                <Clipboard className="h-5 w-5 text-indigo-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-indigo-600">{stats.metrics.assignments.total}</div>
                <div className="flex gap-1 mt-2">
                  <Badge variant="secondary" className="text-xs bg-indigo-100 text-indigo-700">
                    {stats.metrics.assignments.pest} pest
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-2">Total assignments</p>
              </CardContent>
            </Card>
          )}

          {isRegionalMarketing && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
                <BarChart3 className="h-5 w-5 text-cyan-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-cyan-600">
                  {stats.metrics.requests.total > 0 
                    ? Math.round((stats.metrics.requests.completed / stats.metrics.requests.total) * 100) 
                    : 0}%
                </div>
                <div className="flex gap-1 mt-2">
                  <Badge variant="secondary" className="text-xs bg-cyan-100 text-cyan-700">
                    {stats.metrics.requests.completed} completed
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-2">Performance metric</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Request Source Breakdown */}
      {stats.metrics && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Client Requests</CardTitle>
              <Users className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.metrics.requests.client}</div>
              <p className="text-xs text-muted-foreground mt-2">From external clients</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Staff Requests</CardTitle>
              <Users className="h-5 w-5 text-violet-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.metrics.requests.staff}</div>
              <p className="text-xs text-muted-foreground mt-2">From internal staff</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Performance</CardTitle>
              <BarChart3 className="h-5 w-5 text-cyan-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-cyan-600">
                {stats.metrics.requests.total > 0 
                  ? Math.round((stats.metrics.requests.completed / stats.metrics.requests.total) * 100) 
                  : 0}%
              </div>
              <p className="text-xs text-muted-foreground mt-2">Completion rate</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* All Marketing Services - Detailed View */}
      {stats.metrics && (
        <div>
          <h2 className="text-xl font-semibold mb-4">
            {isRegionalMarketing ? "Location Services Overview" : "All Marketing Services"}
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Link href="/dashboard/flight-requests">
              <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-sky-200">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Flight Requests</CardTitle>
                  <Plane className="h-5 w-5 text-sky-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats.metrics.travel.totalFlights}</div>
                  <div className="flex gap-2 mt-3">
                    {stats.metrics.travel.pendingFlights > 0 && (
                      <Badge variant="destructive" className="text-xs">
                        {stats.metrics.travel.pendingFlights} pending
                      </Badge>
                    )}
                    {stats.metrics.travel.approvedFlights > 0 && (
                      <Badge variant="outline" className="text-xs border-green-300 text-green-700">
                        {stats.metrics.travel.approvedFlights} approved
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {isRegionalMarketing ? "Location flight bookings" : "All flight bookings"}
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/dashboard/hotel-requests">
              <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-rose-200">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Hotel Requests</CardTitle>
                  <Hotel className="h-5 w-5 text-rose-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats.metrics.travel.totalHotels}</div>
                  <div className="flex gap-2 mt-3">
                    {stats.metrics.travel.pendingHotels > 0 && (
                      <Badge variant="destructive" className="text-xs">
                        {stats.metrics.travel.pendingHotels} pending
                      </Badge>
                    )}
                    {stats.metrics.travel.approvedHotels > 0 && (
                      <Badge variant="outline" className="text-xs border-green-300 text-green-700">
                        {stats.metrics.travel.approvedHotels} approved
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {isRegionalMarketing ? "Location hotel bookings" : "All hotel bookings"}
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/dashboard/card-requests">
              <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-amber-200">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Card Requests</CardTitle>
                  <Clipboard className="h-5 w-5 text-amber-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats.metrics.travel.totalCards}</div>
                  <div className="flex gap-2 mt-3">
                    {stats.metrics.travel.pendingCards > 0 && (
                      <Badge variant="destructive" className="text-xs">
                        {stats.metrics.travel.pendingCards} pending
                      </Badge>
                    )}
                    {stats.metrics.travel.approvedCards > 0 && (
                      <Badge variant="outline" className="text-xs border-green-300 text-green-700">
                        {stats.metrics.travel.approvedCards} approved
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {isRegionalMarketing ? "Location business cards" : "All business cards"}
                  </p>
                </CardContent>
              </Card>
            </Link>

            {isHeadOffice && (
              <Link href="/dashboard/marketing/protocol">
                <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-indigo-200">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Protocol Services</CardTitle>
                    <Users className="h-5 w-5 text-indigo-500" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">{stats.metrics.travel.totalProtocols}</div>
                    <div className="flex gap-2 mt-3">
                      {(stats.metrics.travel.pendingProtocols || 0) > 0 && (
                        <Badge variant="destructive" className="text-xs">
                          {stats.metrics.travel.pendingProtocols} pending
                        </Badge>
                      )}
                      {(stats.metrics.travel.approvedProtocols || 0) > 0 && (
                        <Badge variant="outline" className="text-xs border-green-300 text-green-700">
                          {stats.metrics.travel.approvedProtocols} approved
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">VIP & event services</p>
                  </CardContent>
                </Card>
              </Link>
            )}
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            {isRegionalMarketing ? "Recent Location Requests" : "My Assigned Requests"}
          </CardTitle>
          <CardDescription>
            {isRegionalMarketing 
              ? "Latest requests from your location - ready for estimate generation" 
              : "Your current task assignments"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.recentRequests.map((request) => (
              <div key={request.id} className="flex items-center justify-between rounded-lg border p-4 hover:border-primary transition-colors">
                <div className="flex-1">
                  <p className="font-medium">{request.client_name || "Unknown Client"}</p>
                  <p className="text-sm text-muted-foreground">Request #{request.id}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      request.status === "completed" 
                        ? "bg-success/10 text-success" 
                        : request.status === "assigned" || request.status === "pending"
                        ? "bg-warning/10 text-warning"
                        : "bg-primary/10 text-primary"
                    }`}
                  >
                    {request.status?.replace("_", " ") || "pending"}
                  </span>
                  {isRegionalMarketing ? (
                    <Button 
                      size="sm" 
                      onClick={() => router.push(`/dashboard/estimates/create?pestRequestId=${request.id}`)}
                      className="gap-2"
                    >
                      <FileText className="h-4 w-4" />
                      Generate Estimate
                    </Button>
                  ) : (
                    <Button 
                      size="sm" 
                      onClick={() => handleStartWork(request.id)}
                      className="gap-2"
                    >
                      <Play className="h-4 w-4" />
                      Start Work
                    </Button>
                  )}
                </div>
              </div>
            ))}
            {stats.recentRequests.length === 0 && (
              <p className="text-center text-sm text-muted-foreground py-8">
                {isRegionalMarketing 
                  ? "No recent requests from your location. New requests will appear here." 
                  : "No assigned requests. You'll see your tasks here when they're assigned to you."}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
