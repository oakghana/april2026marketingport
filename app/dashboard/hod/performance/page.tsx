"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { TrendingUp, TrendingDown, Award, Target, Users, AlertCircle } from "lucide-react"

interface StaffPerformance {
  id: string
  full_name: string
  staff_number: string
  role_display_name: string
  department_name: string
  location_name: string
  requests_submitted: number
  requests_approved: number
  requests_pending: number
  requests_rejected: number
  approval_rate: number
  average_processing_time: number
  performance_score: number
  trend: "up" | "down" | "stable"
  monthly_target: number
  monthly_achieved: number
  last_activity: string
}

interface TeamMetrics {
  averagePerformance: number
  totalRequests: number
  teamApprovalRate: number
  topPerformer: string
  needsAttention: number
}

export default function HODPerformancePage() {
  const [staff, setStaff] = useState<StaffPerformance[]>([])
  const [metrics, setMetrics] = useState<TeamMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedStaff, setSelectedStaff] = useState<StaffPerformance | null>(null)

  useEffect(() => {
    fetchPerformanceData()
  }, [])

  const fetchPerformanceData = async () => {
    try {
      const res = await fetch("/api/hod/performance")
      
      if (!res.ok) {
        throw new Error("Failed to fetch performance data")
      }

      const data = await res.json()
      setMetrics(data.metrics || {
        averagePerformance: 0,
        totalRequests: 0,
        teamApprovalRate: 0,
        topPerformer: "",
        needsAttention: 0,
      })
      setStaff(data.staff || [])
    } catch (error) {
      console.error("Error fetching performance data:", error)
      setMetrics({
        averagePerformance: 0,
        totalRequests: 0,
        teamApprovalRate: 0,
        topPerformer: "",
        needsAttention: 0,
      })
      setStaff([])
    } finally {
      setLoading(false)
    }
  }

  const getPerformanceBadge = (score: number) => {
    if (score >= 95) return <Badge className="bg-green-500">Excellent</Badge>
    if (score >= 85) return <Badge className="bg-blue-500">Good</Badge>
    if (score >= 75) return <Badge className="bg-yellow-500">Average</Badge>
    return <Badge variant="destructive">Needs Improvement</Badge>
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "up":
        return <TrendingUp className="h-4 w-4 text-green-500" />
      case "down":
        return <TrendingDown className="h-4 w-4 text-red-500" />
      default:
        return <div className="h-4 w-4" />
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading performance data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Team Performance</h1>
        <p className="text-muted-foreground">Monitor and track your team's performance metrics</p>
      </div>

      {/* Team Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Performance</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.averagePerformance}%</div>
            <Progress value={metrics?.averagePerformance} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.totalRequests}</div>
            <p className="text-xs text-muted-foreground mt-2">This month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approval Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.teamApprovalRate}%</div>
            <p className="text-xs text-muted-foreground mt-2">Team average</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Top Performer</CardTitle>
            <Award className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold truncate">{metrics?.topPerformer}</div>
            <p className="text-xs text-muted-foreground mt-2">96% score</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Needs Attention</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.needsAttention}</div>
            <p className="text-xs text-muted-foreground mt-2">Staff members</p>
          </CardContent>
        </Card>
      </div>

      {/* Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle>Staff Performance Details</CardTitle>
          <CardDescription>Detailed performance metrics for all team members</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Staff</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Location</TableHead>
                <TableHead className="text-right">Requests</TableHead>
                <TableHead className="text-right">Approval Rate</TableHead>
                <TableHead className="text-right">Performance</TableHead>
                <TableHead className="text-right">Trend</TableHead>
                <TableHead className="text-right">Target Progress</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((member) => (
                <TableRow key={member.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>
                          {member.full_name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{member.full_name}</p>
                        <p className="text-xs text-muted-foreground">{member.staff_number}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{member.role_display_name}</TableCell>
                  <TableCell>{member.location_name}</TableCell>
                  <TableCell className="text-right">
                    <div className="text-sm">
                      <p className="font-medium">{member.requests_submitted}</p>
                      <p className="text-xs text-muted-foreground">
                        {member.requests_approved} approved
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">{member.approval_rate.toFixed(1)}%</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <span className="font-medium">{member.performance_score}%</span>
                      {getPerformanceBadge(member.performance_score)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">{getTrendIcon(member.trend)}</TableCell>
                  <TableCell className="text-right">
                    <div className="w-24">
                      <Progress
                        value={(member.monthly_achieved / member.monthly_target) * 100}
                        className="h-2"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        {member.monthly_achieved}/{member.monthly_target}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedStaff(member)}>
                      Details
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Staff Detail Dialog */}
      <Dialog open={!!selectedStaff} onOpenChange={() => setSelectedStaff(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Performance Details: {selectedStaff?.full_name}</DialogTitle>
            <DialogDescription>Comprehensive performance metrics and insights</DialogDescription>
          </DialogHeader>
          {selectedStaff && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Staff Number</p>
                  <p className="font-medium">{selectedStaff.staff_number}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Role</p>
                  <p className="font-medium">{selectedStaff.role_display_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Location</p>
                  <p className="font-medium">{selectedStaff.location_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Last Activity</p>
                  <p className="font-medium">{selectedStaff.last_activity}</p>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-3">Request Statistics</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Submitted</p>
                    <p className="text-2xl font-bold">{selectedStaff.requests_submitted}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Approved</p>
                    <p className="text-2xl font-bold text-green-600">
                      {selectedStaff.requests_approved}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Pending</p>
                    <p className="text-2xl font-bold text-yellow-600">
                      {selectedStaff.requests_pending}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Rejected</p>
                    <p className="text-2xl font-bold text-red-600">
                      {selectedStaff.requests_rejected}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-3">Performance Metrics</h4>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Overall Performance</span>
                      <span className="font-medium">{selectedStaff.performance_score}%</span>
                    </div>
                    <Progress value={selectedStaff.performance_score} />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Approval Rate</span>
                      <span className="font-medium">{selectedStaff.approval_rate.toFixed(1)}%</span>
                    </div>
                    <Progress value={selectedStaff.approval_rate} />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Monthly Target Progress</span>
                      <span className="font-medium">
                        {selectedStaff.monthly_achieved}/{selectedStaff.monthly_target}
                      </span>
                    </div>
                    <Progress
                      value={(selectedStaff.monthly_achieved / selectedStaff.monthly_target) * 100}
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-2">Additional Insights</h4>
                <div className="space-y-2 text-sm">
                  <p>
                    <span className="text-muted-foreground">Average Processing Time:</span>{" "}
                    <span className="font-medium">{selectedStaff.average_processing_time} days</span>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Performance Trend:</span>{" "}
                    <span className="font-medium capitalize">{selectedStaff.trend}</span>
                  </p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
