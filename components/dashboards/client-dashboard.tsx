"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  FileText,
  Clock,
  Wallet,
  Bug,
  Sparkles,
  MessageSquare,
  ArrowUpRight,
  ShieldCheck,
  CalendarDays,
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { WORKFLOW_STAGES } from "@/lib/workflow-status"

export function ClientDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState({
    activeRequests: 0,
    pendingUpdates: 0,
  })
  const [requests, setRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Helper function to get user-friendly status display
  const getStatusDisplay = (status: string) => {
    const stageConfig = WORKFLOW_STAGES.find(s => s.stage === status)
    if (stageConfig) {
      return {
        label: stageConfig.name,
        variant: getStatusVariant(status)
      }
    }
    
    // Fallback to readable status
    return {
      label: status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      variant: getStatusVariant(status)
    }
  }

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    if (status === "payment_completed" || status === "completed" || status === "paid") return "default"
    if (status === "invoice_generated" || status === "invoice_sent" || status === "estimate_approved") return "secondary"
    if (status === "payment_partial") return "outline"
    return "secondary"
  }

  useEffect(() => {
    async function fetchData() {
      if (!user) return

      try {
        const response = await fetch(`/api/pest-requests?userId=${user.id}&userRole=${user.role_name}`)
        const result = await response.json()

        if (result.success) {
          const userRequests = result.data
          setRequests(userRequests.slice(0, 5)) // Show latest 5
          
          // Count active requests (not completed or rejected)
          const activeStatuses = [
            "pending", "assigned", "in progress", "submitted", "pending_hod", "hod_approved",
            "estimate_draft", "estimate_pending", "estimate_approved", "invoice_generated", 
            "invoice_sent", "payment_partial"
          ]
          
          setStats({
            activeRequests: userRequests.filter((r: any) => activeStatuses.includes(r.status)).length,
            pendingUpdates: userRequests.filter((r: any) => r.status === "pending" || r.status === "submitted").length,
          })
        }
      } catch (error) {
        console.error("[v0] Error fetching client data:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [user])

  const outstandingBalance = 0 // Placeholder - will be calculated from invoices when available
  const recentPaymentTotal = 0 // Placeholder - will be calculated from payments when available

  const quickActions = [
    {
      label: "Request Service",
      description: "Submit a new pest request in minutes",
      href: "/dashboard/requests/new?type=pest-control",
      icon: Sparkles,
    },
    {
      label: "Talk to Marketing",
      description: "Message your assigned marketing staff",
      href: "mailto:marketing@qccgh.com",
      icon: MessageSquare,
    },
  ]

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
    <div className="space-y-8">
          <div className="rounded-3xl border bg-gradient-to-br from-emerald-600 via-emerald-500 to-amber-400 p-6 text-white shadow-lg">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.3em] text-white/70">Client Workspace</p>
                <h1 className="text-3xl font-bold tracking-tight lg:text-4xl">Welcome back, {user?.full_name}</h1>
                <p className="mt-2 max-w-2xl text-white/80">
                  Monitor every stage of your pest-control requests, keep invoices in sync with Accounts, and download
                  approved documents directly from your dashboard.
                </p>
              </div>
              <div className="flex flex-col gap-2 rounded-2xl bg-white/10 p-4 text-sm text-white/90">
                <div className="flex items-center justify-between">
                  <span>Active Requests</span>
                  <span className="text-lg font-semibold">{stats.activeRequests}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Outstanding Balance</span>
                  <span className="text-lg font-semibold">GHS {outstandingBalance.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {quickActions.map(action => (
              <Card key={action.label} className="border-emerald-100/60 shadow-sm">
                <CardHeader className="flex flex-row items-start justify-between space-y-0">
                  <div>
                    <CardTitle className="text-base font-semibold text-emerald-900">{action.label}</CardTitle>
                    <CardDescription className="mt-1 text-sm text-muted-foreground">{action.description}</CardDescription>
                  </div>
                  <action.icon className="h-4 w-4 text-emerald-500" />
                </CardHeader>
                <CardContent>
                  <Button asChild variant="outline" className="w-full justify-between">
                    <Link href={action.href}>
                      Go now
                      <ArrowUpRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Active Requests</CardTitle>
                <FileText className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.activeRequests}</div>
                <p className="text-xs text-muted-foreground">Currently in progress</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Awaiting Your Update</CardTitle>
                <Clock className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.pendingUpdates}</div>
                <p className="text-xs text-muted-foreground">Provide details to keep work moving</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Outstanding Balance</CardTitle>
                <Wallet className="h-4 w-4 text-red-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">GHS {outstandingBalance.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">Based on invoices routed via Accounts</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Recent Payments</CardTitle>
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">GHS {recentPaymentTotal.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">Last 3 receipts captured</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>My Service Requests</CardTitle>
                  <CardDescription>Track progress from submission to payment</CardDescription>
                </div>
                <Link href="/dashboard/pest-requests">
                  <Button size="sm" variant="outline">
                    View All
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {requests.length === 0 ? (
                  <div className="text-center py-8">
                    <Bug className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground mb-4">No service requests found</p>
                    <Link href="/dashboard/requests/new?type=pest-control">
                      <Button>Create New Request</Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {requests.map(request => {
                      const statusDisplay = getStatusDisplay(request.status)
                      return (
                        <div
                          key={request.id}
                          className="rounded-2xl border p-4 transition hover:border-emerald-300"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div>
                              <p className="font-semibold">{request.client?.name || "Service Request"}</p>
                              <p className="text-sm text-muted-foreground">{request.service_type}</p>
                            </div>
                            <Badge variant={statusDisplay.variant}>{statusDisplay.label}</Badge>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                            <span>
                              Request ID: <strong>{request.request_number || request.id}</strong>
                            </span>
                            {request.estimate_number && (
                              <span>
                                Estimate: <strong>{request.estimate_number}</strong>
                              </span>
                            )}
                            {request.has_estimate && !request.invoice_generated && (
                              <span className="text-amber-600">Estimate ready, awaiting invoice</span>
                            )}
                          </div>
                          <div className="mt-4 flex flex-wrap gap-2">
                            <Button asChild variant="outline" size="sm">
                              <Link href={`/dashboard/pest-requests/${request.id}`}>View details</Link>
                            </Button>
                            {request.has_estimate && (
                              <Button asChild size="sm" variant="ghost">
                                <Link href="/client-portal">Download estimate</Link>
                              </Button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

          </div>

      <Card>
        <CardHeader>
          <CardTitle>Need Help?</CardTitle>
          <CardDescription>Accounts, Payments, or workflow questions</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">
              The Accounts module mirrors everything you see here. Reach out anytime to reconcile a document or request a
              change.
            </p>
            <div className="mt-3 space-y-1 text-sm">
              <p>marketing@qccgh.com • +233 (0) 302 000 000</p>
              <p>Accounts desk: accounts@qccgh.com</p>
            </div>
          </div>
          <Button asChild>
            <Link href="mailto:marketing@qccgh.com?subject=Client%20Dashboard%20Support">Contact Support</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
