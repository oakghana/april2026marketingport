"use client"

import { useEffect, useState, useCallback, memo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FileText, TrendingUp, AlertCircle, CheckCircle, Clock, Users, Activity } from "lucide-react"
import {
  Line,
  Bar,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  BarChart,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"

interface DashboardStats {
  // Estimates
  totalEstimates: number
  draftEstimates: number
  approvedEstimates: number
  estimatesWithJCR: number
  totalEstimateValue: number
  
  // Invoices
  totalInvoices: number
  totalInvoiceAmount: number
  totalPayments: number
  totalPaidAmount: number
  outstandingAmount: number
  collectionRate: number
  pendingInvoices: number
  paidInvoices: number
  overdueInvoices: number
  revenueData: Array<{
    month: string
    invoiced: number
    collected: number
    outstanding: number
  }>
  invoiceAging: Array<{
    period: string
    amount: number
  }>
  paymentStatusData: Array<{
    status: string
    count: number
  }>
  topClients: Array<{
    name: string
    revenue: number
  }>
  recentInvoices: number
  recentPayments: number
}

const COLORS = {
  primary: "#0ea5e9", // Sky blue
  success: "#10b981", // Emerald green
  warning: "#f59e0b", // Amber
  danger: "#ef4444", // Red
  info: "#6366f1", // Indigo
  muted: "#64748b", // Slate
}

const PIE_COLORS = [COLORS.success, COLORS.warning, COLORS.danger]

export function AccountsDashboard({ user }: { user: any }) {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchDashboardStats = useCallback(async () => {
    try {
      const [dashboardRes, estimatesRes] = await Promise.all([
        fetch("/api/accounts/dashboard").catch(err => {
          console.error("Dashboard API error:", err)
          return { ok: false }
        }),
        fetch("/api/estimates/stats").catch(err => {
          console.error("Estimates API error:", err)
          return { ok: false }
        })
      ])
      
      const dashboardData = dashboardRes.ok ? await dashboardRes.json() : {
        totalInvoices: 0,
        totalInvoiceAmount: 0,
        totalPayments: 0,
        totalPaidAmount: 0,
        outstandingAmount: 0,
        collectionRate: 0,
        pendingInvoices: 0,
        paidInvoices: 0,
        overdueInvoices: 0,
        revenueData: [],
        invoiceAging: [],
        paymentStatusData: [],
        topClients: [],
        recentInvoices: 0,
        recentPayments: 0
      }
      
      const estimatesData = estimatesRes.ok ? await estimatesRes.json() : {
        totalEstimates: 0,
        draftEstimates: 0,
        approvedEstimates: 0,
        estimatesWithJCR: 0,
        totalEstimateValue: 0
      }
      
      setStats({
        ...dashboardData,
        ...estimatesData
      })
    } catch (error) {
      console.error("[v0] Error fetching dashboard stats:", error)
      setStats({
        totalEstimates: 0,
        draftEstimates: 0,
        approvedEstimates: 0,
        estimatesWithJCR: 0,
        totalEstimateValue: 0,
        totalInvoices: 0,
        totalInvoiceAmount: 0,
        totalPayments: 0,
        totalPaidAmount: 0,
        outstandingAmount: 0,
        collectionRate: 0,
        pendingInvoices: 0,
        paidInvoices: 0,
        overdueInvoices: 0,
        revenueData: [],
        invoiceAging: [],
        paymentStatusData: [],
        topClients: [],
        recentInvoices: 0,
        recentPayments: 0
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDashboardStats()
  }, [fetchDashboardStats])

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading financial dashboard...</p>
        </div>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="flex h-96 items-center justify-center">
        <p className="text-muted-foreground">Failed to load dashboard data</p>
      </div>
    )
  }

  const conversionRate = stats.totalEstimates > 0 
    ? Math.round((stats.totalInvoices / stats.totalEstimates) * 100)
    : 0

  return (
    <div className="space-y-6">
      {/* JCR Estimates Alert - Prominent with Floating Badge */}
      {stats.estimatesWithJCR > 0 && (
        <div className="relative">
          {/* Floating Badge */}
          <div className="absolute -top-3 -right-3 z-20 animate-bounce">
            <Badge className="bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-2xl px-4 py-2 text-sm font-bold border-4 border-white">
              {stats.estimatesWithJCR} PENDING
            </Badge>
          </div>
          
          <Card className="border-4 border-purple-500 bg-gradient-to-r from-purple-50 via-purple-100 to-blue-100 shadow-2xl hover:shadow-3xl transition-all duration-300 relative overflow-hidden">
            {/* Animated Background Pattern */}
            <div className="absolute inset-0 opacity-10">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent animate-shimmer" style={{ animationDuration: '3s' }} />
            </div>
            
            <CardContent className="p-8 relative z-10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <div className="p-5 bg-gradient-to-br from-purple-600 to-purple-800 rounded-2xl shadow-2xl">
                      <FileText className="h-12 w-12 text-white" />
                    </div>
                    {/* Pulsing Ring */}
                    <div className="absolute inset-0 rounded-2xl animate-ping bg-purple-400 opacity-75" style={{ animationDuration: '2s' }} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-sm font-bold text-purple-700 uppercase tracking-wide">⚡ Action Required</span>
                      <Badge className="bg-red-500 text-white text-xs animate-pulse">Urgent</Badge>
                    </div>
                    <p className="text-4xl font-black text-purple-900 mb-2">{stats.estimatesWithJCR} JCR Estimates</p>
                    <p className="text-base text-purple-700 font-semibold">
                      Ready for invoice generation • Total Value: <span className="text-purple-900 font-bold">GH₵ {stats.totalEstimateValue.toLocaleString()}</span>
                    </p>
                  </div>
                </div>
                <a href="/dashboard/invoices/raise?filter=jcr" className="group relative inline-flex items-center px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-800 hover:from-purple-700 hover:to-purple-900 text-white font-bold rounded-xl shadow-2xl transition-all duration-300 hover:scale-110 hover:shadow-purple-500/50 overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                  <FileText className="h-6 w-6 mr-3 relative z-10" />
                  <span className="relative z-10">Raise Invoices Now</span>
                  <svg className="h-6 w-6 ml-3 group-hover:translate-x-1 transition-transform relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </a>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Key Metrics - First Row with Floating Badges */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="relative group">
          {stats.estimatesWithJCR > 0 && (
            <div className="absolute -top-2 -right-2 z-10">
              <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg px-2 py-1 text-xs font-semibold border-2 border-white animate-pulse">
                {stats.estimatesWithJCR} JCR
              </Badge>
            </div>
          )}
          <Card className="border-l-4 border-l-purple-500 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-purple-50 to-white group-hover:scale-105 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-400/0 via-purple-400/10 to-purple-400/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-slate-700">Total Estimates</CardTitle>
              <div className="p-2 bg-purple-100 rounded-lg group-hover:bg-purple-200 transition-colors">
                <FileText className="h-5 w-5 text-purple-600" />
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">{stats.totalEstimates}</div>
              <p className="text-xs text-slate-600 mt-1 font-medium">
                {stats.estimatesWithJCR} with JCR • {conversionRate}% converted
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="relative group">
          <div className="absolute -top-2 -right-2 z-10">
            <Badge className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg px-2 py-1 text-xs font-semibold border-2 border-white">
              Invoiced
            </Badge>
          </div>
          <Card className="border-l-4 border-l-blue-500 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-blue-50 to-white group-hover:scale-105 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-400/0 via-blue-400/10 to-blue-400/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-slate-700">Total Invoiced</CardTitle>
              <div className="p-2 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition-colors">
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">GH₵ {stats.totalInvoiceAmount.toLocaleString()}</div>
              <p className="text-xs text-slate-600 mt-1 font-medium">{stats.totalInvoices} invoices raised</p>
            </CardContent>
          </Card>
        </div>

        <div className="relative group">
          <div className="absolute -top-2 -right-2 z-10">
            <Badge className="bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg px-2 py-1 text-xs font-semibold border-2 border-white">
              Collected
            </Badge>
          </div>
          <Card className="border-l-4 border-l-emerald-500 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-green-50 to-white group-hover:scale-105 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-green-400/0 via-green-400/10 to-green-400/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-slate-700">Total Collected</CardTitle>
              <div className="p-2 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">GH₵ {stats.totalPaidAmount.toLocaleString()}</div>
              <p className="text-xs text-slate-600 mt-1 font-medium">{stats.totalPayments} payments received</p>
            </CardContent>
          </Card>
        </div>

        <div className="relative group">
          {stats.outstandingAmount > 0 && (
            <div className="absolute -top-2 -right-2 z-10">
              <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg px-2 py-1 text-xs font-semibold border-2 border-white animate-pulse">
                Pending
              </Badge>
            </div>
          )}
          <Card className="border-l-4 border-l-amber-500 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-amber-50 to-white group-hover:scale-105 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-amber-400/0 via-amber-400/10 to-amber-400/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-slate-700">Outstanding</CardTitle>
              <div className="p-2 bg-amber-100 rounded-lg group-hover:bg-amber-200 transition-colors">
                <Clock className="h-5 w-5 text-amber-600" />
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">GH₵ {stats.outstandingAmount.toLocaleString()}</div>
              <p className="text-xs text-slate-600 mt-1 font-medium">{stats.pendingInvoices} pending invoices</p>
            </CardContent>
          </Card>
        </div>

        <div className="relative group lg:col-span-4 md:col-span-2">
          <div className="absolute -top-2 -right-2 z-10">
            <Badge className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg px-3 py-1 text-xs font-semibold border-2 border-white">
              Performance
            </Badge>
          </div>
          <Card className="border-l-4 border-l-indigo-500 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-indigo-50 to-white group-hover:scale-[1.02] relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-400/0 via-indigo-400/10 to-indigo-400/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-slate-700">Collection Rate</CardTitle>
              <div className="p-2 bg-indigo-100 rounded-lg group-hover:bg-indigo-200 transition-colors">
                <TrendingUp className="h-5 w-5 text-indigo-600" />
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">{stats.collectionRate}%</div>
              <p className="text-xs text-slate-600 mt-1 font-medium">Payment efficiency</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-slate-100">
          <CardTitle className="flex items-center gap-2 text-slate-700">
            <Activity className="h-5 w-5" />
            Revenue Trends (Last 12 Months)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ChartContainer
            config={{
              invoiced: {
                label: "Invoiced",
                color: COLORS.primary,
              },
              collected: {
                label: "Collected",
                color: COLORS.success,
              },
              outstanding: {
                label: "Outstanding",
                color: COLORS.warning,
              },
            }}
            className="h-[350px]"
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={stats.revenueData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" style={{ fontSize: "12px" }} />
                <YAxis stroke="#64748b" style={{ fontSize: "12px" }} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
                <Bar dataKey="invoiced" fill="var(--color-invoiced)" name="Invoiced (GH₵)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="collected" fill="var(--color-collected)" name="Collected (GH₵)" radius={[4, 4, 0, 0]} />
                <Line
                  type="monotone"
                  dataKey="outstanding"
                  stroke="var(--color-outstanding)"
                  strokeWidth={2}
                  name="Outstanding (GH₵)"
                  dot={{ fill: "var(--color-outstanding)", r: 4 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-slate-100">
            <CardTitle className="flex items-center gap-2 text-slate-700">
              <AlertCircle className="h-5 w-5" />
              Invoice Aging Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ChartContainer
              config={{
                amount: {
                  label: "Amount (GH₵)",
                  color: COLORS.info,
                },
              }}
              className="h-[280px]"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.invoiceAging} layout="horizontal">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="category" dataKey="period" stroke="#64748b" style={{ fontSize: "11px" }} />
                  <YAxis type="number" stroke="#64748b" style={{ fontSize: "11px" }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="amount" fill="var(--color-amount)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-slate-100">
            <CardTitle className="flex items-center gap-2 text-slate-700">
              <FileText className="h-5 w-5" />
              Invoice Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-[280px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.paymentStatusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ status, count, percent }) => `${status}: ${count} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={90}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {stats.paymentStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2 shadow-sm">
          <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-slate-100">
            <CardTitle className="flex items-center gap-2 text-slate-700">
              <Users className="h-5 w-5" />
              Top 10 Clients by Revenue
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ChartContainer
              config={{
                revenue: {
                  label: "Revenue (GH₵)",
                  color: COLORS.primary,
                },
              }}
              className="h-[300px]"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.topClients} layout="vertical" margin={{ left: 120, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" stroke="#64748b" style={{ fontSize: "11px" }} />
                  <YAxis dataKey="name" type="category" stroke="#64748b" width={110} style={{ fontSize: "10px" }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="shadow-lg hover:shadow-xl transition-all duration-300 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-white to-blue-50 opacity-50" />
          <CardHeader className="border-b bg-gradient-to-r from-slate-100 to-blue-100 relative z-10">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-slate-700">
                <Activity className="h-5 w-5" />
                Recent Activity
              </CardTitle>
              <Badge variant="outline" className="text-xs">Last 7 Days</Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-6 relative z-10">
            <div className="space-y-4">
              <div className="group relative">
                {stats.recentInvoices > 0 && (
                  <div className="absolute -top-2 -right-2 z-10">
                    <Badge className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg px-2 py-1 text-xs font-semibold border-2 border-white">
                      New
                    </Badge>
                  </div>
                )}
                <div className="flex items-center justify-between p-5 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border-2 border-blue-100 group-hover:border-blue-300 transition-all duration-300 group-hover:shadow-lg group-hover:scale-105 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-400/0 via-blue-400/10 to-blue-400/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                  <div className="relative z-10">
                    <p className="text-sm font-semibold text-slate-700">Invoices (7 days)</p>
                    <p className="text-xs text-slate-600 mt-1 font-medium">Recently raised</p>
                  </div>
                  <div className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">{stats.recentInvoices}</div>
                </div>
              </div>

              <div className="group relative">
                {stats.recentPayments > 0 && (
                  <div className="absolute -top-2 -right-2 z-10">
                    <Badge className="bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg px-2 py-1 text-xs font-semibold border-2 border-white">
                      Received
                    </Badge>
                  </div>
                )}
                <div className="flex items-center justify-between p-5 bg-gradient-to-r from-emerald-50 to-green-50 rounded-xl border-2 border-emerald-100 group-hover:border-emerald-300 transition-all duration-300 group-hover:shadow-lg group-hover:scale-105 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-400/0 via-emerald-400/10 to-emerald-400/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                  <div className="relative z-10">
                    <p className="text-sm font-semibold text-slate-700">Payments (7 days)</p>
                    <p className="text-xs text-slate-600 mt-1 font-medium">Recently received</p>
                  </div>
                  <div className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-transparent">{stats.recentPayments}</div>
                </div>
              </div>

              <div className="group relative">
                {stats.overdueInvoices > 0 && (
                  <div className="absolute -top-2 -right-2 z-10">
                    <Badge className="bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg px-2 py-1 text-xs font-semibold border-2 border-white animate-pulse">
                      Alert
                    </Badge>
                  </div>
                )}
                <div className="flex items-center justify-between p-5 bg-gradient-to-r from-red-50 to-orange-50 rounded-xl border-2 border-red-100 group-hover:border-red-300 transition-all duration-300 group-hover:shadow-lg group-hover:scale-105 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-red-400/0 via-red-400/10 to-red-400/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                  <div className="relative z-10">
                    <p className="text-sm font-semibold text-slate-700">Overdue Invoices</p>
                    <p className="text-xs text-slate-600 mt-1 font-medium">Requires attention</p>
                  </div>
                  <div className="text-4xl font-bold bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent">{stats.overdueInvoices}</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
