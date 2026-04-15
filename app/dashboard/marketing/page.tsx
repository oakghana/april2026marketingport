"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Users,
  FileText,
  Calendar,
  Briefcase,
  CreditCard,
  Plane,
  Building2,
  ClipboardList,
  Loader2,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

type AssignmentStatus = "pending" | "in_progress" | "completed" | string

interface Assignment {
  id: string
  title: string
  description: string
  status: AssignmentStatus
  priority: string
  due_date: string
  assigned_date: string
  task_type: string
  location?: { name: string }
}

interface DashboardStats {
  totalAssignments: number
  completedAssignments: number
  pendingAssignments: number
  overdueAssignments: number
  completionRate: number
  avgCompletionTime: number
}

interface RecentActivity {
  id: string
  type: string
  description: string
  timestamp: string
  status: AssignmentStatus
}

interface WorkstreamStat {
  key: string
  label: string
  href: string
  icon: LucideIcon
  total: number
  completed: number
  inProgress: number
}

const WORKSTREAM_META: Record<string, { label: string; href: string; icon: LucideIcon }> = {
  meeting: { label: "Meetings", href: "/dashboard/marketing/meetings", icon: Briefcase },
  card_request: { label: "Card Requests", href: "/dashboard/card-requests", icon: CreditCard },
  flight_booking: { label: "Flight Bookings", href: "/dashboard/marketing/flights", icon: Plane },
  hotel_booking: { label: "Hotel Bookings", href: "/dashboard/marketing/hotels", icon: Building2 },
  general: { label: "Department Tasks", href: "/dashboard/assignments", icon: ClipboardList },
}

const normalizeTaskType = (type?: string) => (type ? type.toLowerCase().replace(/\s+/g, "_") : "general")
const getWorkstreamMeta = (typeKey: string) => WORKSTREAM_META[typeKey] ?? WORKSTREAM_META.general
const formatStatusLabel = (status?: string) =>
  status ? status.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()) : "Pending"

const safeDate = (value?: string) => (value ? new Date(value) : null)
const formatDate = (value?: string) => {
  const parsed = safeDate(value)
  if (!parsed || Number.isNaN(parsed.getTime())) return "--"
  return parsed.toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

const getTaskDestination = (assignment: Assignment) => getWorkstreamMeta(normalizeTaskType(assignment.task_type)).href

export default function MarketingDashboardPage() {
  const { user } = useAuth()
  const { toast } = useToast()

  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [workstreams, setWorkstreams] = useState<WorkstreamStat[]>([])
  const [actionLoading, setActionLoading] = useState<Record<string, "mark_in_progress" | "mark_complete" | undefined>>({})
  const [loading, setLoading] = useState(true)

  const displayName = user?.full_name?.split(" ")[0] ?? "Team"
  const roleLabel = user?.role_display_name ?? "Marketing staff"

  const recomputeDashboardState = useCallback((assignmentList: Assignment[]) => {
    setAssignments(assignmentList)

    const completed = assignmentList.filter((a) => a.status === "completed")
    const pending = assignmentList.filter((a) => a.status === "pending" || a.status === "in_progress")
    const overdue = assignmentList.filter((a) => {
      if (a.status === "completed") return false
      const due = safeDate(a.due_date)
      return due ? due.getTime() < Date.now() : false
    })
    const completionRate = assignmentList.length ? Math.round((completed.length / assignmentList.length) * 100) : 0

    setStats({
      totalAssignments: assignmentList.length,
      completedAssignments: completed.length,
      pendingAssignments: pending.length,
      overdueAssignments: overdue.length,
      completionRate,
      avgCompletionTime: 0,
    })

    const streamAggregator: Record<string, WorkstreamStat> = {}
    assignmentList.forEach((assignment) => {
      const key = normalizeTaskType(assignment.task_type)
      const meta = getWorkstreamMeta(key)
      if (!streamAggregator[key]) {
        streamAggregator[key] = {
          key,
          label: meta.label,
          href: meta.href,
          icon: meta.icon,
          total: 0,
          completed: 0,
          inProgress: 0,
        }
      }
      streamAggregator[key].total += 1
      if (assignment.status === "completed") {
        streamAggregator[key].completed += 1
      }
      if (assignment.status === "in_progress") {
        streamAggregator[key].inProgress += 1
      }
    })
    setWorkstreams(Object.values(streamAggregator))

    const activity = assignmentList
      .slice()
      .sort((a, b) => (safeDate(b.assigned_date)?.getTime() ?? 0) - (safeDate(a.assigned_date)?.getTime() ?? 0))
      .slice(0, 5)
      .map((a) => ({
        id: a.id,
        type: normalizeTaskType(a.task_type),
        description: a.title,
        timestamp: a.assigned_date,
        status: a.status,
      }))
    setRecentActivity(activity)
  }, [])

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/marketing-assignments?limit=50", { cache: "no-store" })
      const payload = await response.json()

      if (!response.ok) {
        throw new Error(payload.error || "Unable to load assignments")
      }

      recomputeDashboardState(payload.data || [])
    } catch (error: any) {
      console.error("Error fetching dashboard data", error)
      toast({
        variant: "destructive",
        title: "Unable to load dashboard",
        description: error?.message || "Please try again.",
      })
      recomputeDashboardState([])
    } finally {
      setLoading(false)
    }
  }, [recomputeDashboardState, toast])

  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  const getPriorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case "high":
        return "destructive"
      case "medium":
        return "default"
      case "low":
        return "secondary"
      default:
        return "outline"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "completed":
        return "default"
      case "in_progress":
        return "secondary"
      case "pending":
        return "outline"
      default:
        return "outline"
    }
  }

  const handleAssignmentAction = async (assignmentId: string, action: "mark_in_progress" | "mark_complete") => {
    setActionLoading((prev) => ({ ...prev, [assignmentId]: action }))
    try {
      const response = await fetch("/api/marketing-assignments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignmentId, action }),
      })

      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error || "Unable to update task")
      }

      toast({
        title: action === "mark_complete" ? "Task completed" : "Task updated",
        description: result?.data?.task_description || "Status has been saved.",
      })

      await fetchDashboardData()
    } catch (error: any) {
      console.error("Assignment update error", error)
      toast({
        variant: "destructive",
        title: "Update failed",
        description: error?.message || "Please try again.",
      })
    } finally {
      setActionLoading((prev) => ({ ...prev, [assignmentId]: undefined }))
    }
  }

  const inProgressAssignments = assignments.filter((assignment) => assignment.status === "in_progress").slice(0, 4)
  const upcomingDeadlines = assignments
    .filter((assignment) => assignment.status !== "completed")
    .sort(
      (a, b) => (safeDate(a.due_date)?.getTime() ?? Number.MAX_SAFE_INTEGER) - (safeDate(b.due_date)?.getTime() ?? Number.MAX_SAFE_INTEGER),
    )
    .slice(0, 4)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-muted-foreground text-sm">Loading your marketing workspace…</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="border-b pb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Head Office Marketing Workspace</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Welcome back, {displayName}. You are signed in as {roleLabel}. Monitor every assignment and keep your department moving.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Assignments</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalAssignments ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">All active responsibilities assigned to you</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats?.completedAssignments ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">{stats?.completionRate ?? 0}% completion rate</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">In Progress</CardTitle>
            <Clock className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats?.pendingAssignments ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Currently underway</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Overdue</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats?.overdueAssignments ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Require immediate attention</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">My Workstreams</CardTitle>
          <CardDescription>Meetings, travel support, and card engagements assigned to you</CardDescription>
        </CardHeader>
        <CardContent>
          {workstreams.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground text-sm">
              No active workstreams yet. New tasks will appear here automatically.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {workstreams.map((stream) => {
                const Icon = stream.icon
                const utilization = stream.total
                  ? Math.round(((stream.completed + stream.inProgress) / stream.total) * 100)
                  : 0

                return (
                  <Link key={stream.key} href={stream.href} className="group">
                    <div className="rounded-xl border bg-card hover:border-foreground/20 transition-colors p-4 h-full">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="text-xs uppercase tracking-wide text-muted-foreground">{stream.label}</p>
                          <p className="text-xl font-semibold mt-1">{stream.total}</p>
                        </div>
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <div className="space-y-2 text-xs text-muted-foreground">
                        <div className="flex items-center justify-between">
                          <span>In progress</span>
                          <span className="font-medium text-foreground">{stream.inProgress}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Completed</span>
                          <span className="font-medium text-foreground">{stream.completed}</span>
                        </div>
                        <Progress value={utilization} className="h-1.5" />
                        <div className="flex items-center justify-between text-[11px]">
                          <span>Utilization</span>
                          <span className="font-medium">{utilization}%</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">Performance Overview</CardTitle>
          <CardDescription>Your completion rate this period</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Completion Rate</span>
              <span className="font-medium">{stats?.completionRate ?? 0}%</span>
            </div>
            <Progress value={stats?.completionRate ?? 0} className="h-2" />
            <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-green-600" />
                <span>Completed: {stats?.completedAssignments ?? 0}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-blue-600" />
                <span>In Progress: {stats?.pendingAssignments ?? 0}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-red-600" />
                <span>Overdue: {stats?.overdueAssignments ?? 0}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {inProgressAssignments.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-medium">In Progress</CardTitle>
                <CardDescription>Continue the work already underway</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {inProgressAssignments.map((assignment) => (
                <div key={assignment.id} className="rounded-lg border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">{assignment.title}</p>
                      <p className="text-xs text-muted-foreground">
                        Due {formatDate(assignment.due_date)} · {formatStatusLabel(assignment.status)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link href={getTaskDestination(assignment)}>
                        <Button variant="outline" size="sm">
                          Continue task
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        onClick={() => handleAssignmentAction(assignment.id, "mark_complete")}
                        disabled={Boolean(actionLoading[assignment.id])}
                      >
                        {actionLoading[assignment.id] === "mark_complete" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Mark done"}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-medium">Active Assignments</CardTitle>
              <CardDescription>Your current tasks and deadlines</CardDescription>
            </div>
            <Link href="/dashboard/assignments">
              <Button variant="outline" size="sm">
                View all
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {assignments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              There are no assignments yet. You'll be notified when a task lands on your desk.
            </div>
          ) : (
            <div className="space-y-3">
              {assignments.slice(0, 6).map((assignment) => (
                <div key={assignment.id} className="rounded-lg border px-3 py-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-medium text-sm leading-tight text-foreground">{assignment.title}</h4>
                        <Badge variant={getPriorityColor(assignment.priority)} className="text-xs">
                          {assignment.priority || "Medium"}
                        </Badge>
                      </div>
                      {assignment.description && <p className="text-xs text-muted-foreground line-clamp-2">{assignment.description}</p>}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          <span>Due {formatDate(assignment.due_date)}</span>
                        </div>
                        {assignment.location && (
                          <div className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            <span>{assignment.location.name}</span>
                          </div>
                        )}
                        <Badge variant={getStatusColor(assignment.status)} className="text-xs">
                          {formatStatusLabel(assignment.status)}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {assignment.status === "pending" && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={Boolean(actionLoading[assignment.id])}
                          onClick={() => handleAssignmentAction(assignment.id, "mark_in_progress")}
                        >
                          {actionLoading[assignment.id] === "mark_in_progress" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Start"}
                        </Button>
                      )}
                      {assignment.status !== "completed" && (
                        <Button
                          size="sm"
                          disabled={Boolean(actionLoading[assignment.id])}
                          onClick={() =>
                            handleAssignmentAction(
                              assignment.id,
                              assignment.status === "pending" ? "mark_in_progress" : "mark_complete",
                            )
                          }
                        >
                          {actionLoading[assignment.id]
                            ? <Loader2 className="h-4 w-4 animate-spin" />
                            : assignment.status === "pending"
                              ? "Begin"
                              : "Complete"}
                        </Button>
                      )}
                      <Link href={getTaskDestination(assignment)}>
                        <Button variant="ghost" size="sm">
                          Open
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">Upcoming Deadlines</CardTitle>
          <CardDescription>Stay ahead of meetings, travel and client deliverables</CardDescription>
        </CardHeader>
        <CardContent>
          {upcomingDeadlines.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground text-sm">Nothing urgent. Keep an eye on new assignments.</div>
          ) : (
            <div className="space-y-3">
              {upcomingDeadlines.map((assignment) => (
                <div key={`deadline-${assignment.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2">
                  <div>
                    <p className="text-sm font-medium">{assignment.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Due {formatDate(assignment.due_date)} · {formatStatusLabel(assignment.status)}
                    </p>
                  </div>
                  <Link href={getTaskDestination(assignment)}>
                    <Button variant="outline" size="sm">
                      Review task
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">Latest Activity</CardTitle>
          <CardDescription>Recently assigned or completed work</CardDescription>
        </CardHeader>
        <CardContent>
          {recentActivity.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground text-sm">No activity recorded yet.</div>
          ) : (
            <div className="space-y-3">
              {recentActivity.map((activity) => {
                const meta = getWorkstreamMeta(activity.type)
                const Icon = meta.icon

                return (
                  <div key={activity.id} className="flex items-center justify-between rounded-lg border px-3 py-2">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-medium">{activity.description}</p>
                        <p className="text-xs text-muted-foreground">
                          {meta.label} · {formatDate(activity.timestamp)}
                        </p>
                      </div>
                    </div>
                    <Badge variant={getStatusColor(activity.status)} className="text-xs">
                      {formatStatusLabel(activity.status)}
                    </Badge>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">Quick Actions</CardTitle>
          <CardDescription>Jump straight into your daily workflows</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/dashboard/assignments">
              <Button variant="outline" className="w-full justify-start gap-2 h-auto py-3">
                <FileText className="h-4 w-4" />
                <div className="text-left">
                  <div className="font-medium text-sm">Assignments</div>
                  <div className="text-xs text-muted-foreground">Full task register</div>
                </div>
              </Button>
            </Link>
            <Link href="/dashboard/marketing/meetings">
              <Button variant="outline" className="w-full justify-start gap-2 h-auto py-3">
                <Briefcase className="h-4 w-4" />
                <div className="text-left">
                  <div className="font-medium text-sm">Meeting Requests</div>
                  <div className="text-xs text-muted-foreground">Client engagements</div>
                </div>
              </Button>
            </Link>
            <Link href="/dashboard/marketing/flights">
              <Button variant="outline" className="w-full justify-start gap-2 h-auto py-3">
                <Plane className="h-4 w-4" />
                <div className="text-left">
                  <div className="font-medium text-sm">Flight Bookings</div>
                  <div className="text-xs text-muted-foreground">Travel logistics</div>
                </div>
              </Button>
            </Link>
            <Link href="/dashboard/marketing/hotels">
              <Button variant="outline" className="w-full justify-start gap-2 h-auto py-3">
                <Building2 className="h-4 w-4" />
                <div className="text-left">
                  <div className="font-medium text-sm">Hotel Reservations</div>
                  <div className="text-xs text-muted-foreground">Accommodation follow-up</div>
                </div>
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
