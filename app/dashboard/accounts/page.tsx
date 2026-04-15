"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import Link from "next/link"
import { 
  DollarSign, 
  FileText, 
  CreditCard, 
  Users, 
  TrendingUp, 
  Calendar,
  AlertCircle,
  CheckCircle,
  Clock,
  ArrowUpRight,
  BarChart3,
  PieChart,
  FileCheck,
  Wallet,
  Receipt,
  TrendingDown,
  RefreshCw,
  Download
} from "lucide-react"

interface DashboardStats {
  // Estimates
  totalEstimates: number
  draftEstimates: number
  approvedEstimates: number
  estimatesWithJCR: number
  totalEstimateValue: number
  
  // Invoices
  totalInvoices: number
  paidInvoices: number
  pendingInvoices: number
  overdueInvoices: number
  totalInvoiceAmount: number
  
  // Payments
  totalPayments: number
  totalPaidAmount: number
  outstandingAmount: number
  collectionRate: number
  
  // Trends
  revenueData: Array<{
    month: string
    invoiced: number
    collected: number
    outstanding: number
  }>
  
  // Aging
  invoiceAging: Array<{
    period: string
    amount: number
  }>
  
  // Top clients
  topClients: Array<{
    name: string
    revenue: number
  }>
  
  // Recent activity
  recentInvoices: number
  recentPayments: number
  
  // Payment status
  paymentStatusData: Array<{
    status: string
    count: number
  }>
}

export default function AccountsDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchDashboardStats()
  }, [])

  const fetchDashboardStats = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Fetch actual data from API
      const [dashboardRes, estimatesRes] = await Promise.all([
        fetch("/api/accounts/dashboard"),
        fetch("/api/estimates/stats")
      ])
      
      if (!dashboardRes.ok) {
        throw new Error("Failed to fetch dashboard data")
      }
      
      const dashboardData = await dashboardRes.json()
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
    } catch (error: any) {
      console.error("Failed to fetch dashboard stats:", error)
      setError(error.message || "Failed to load dashboard data")
    } finally {
      setLoading(false)
    }
  }

  const StatCard = ({ title, value, icon: Icon, trend, change, className = "" }: any) => (
    <Card className={className}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
            {trend && (
              <p className="text-xs text-muted-foreground mt-1">{trend}</p>
            )}
            {change && (
              <div className="flex items-center gap-1 mt-2">
                {change.type === 'up' ? (
                  <TrendingUp className="h-3 w-3 text-green-600" />
                ) : (
                  <TrendingDown className="h-3 w-3 text-red-600" />
                )}
                <span className={`text-xs font-medium ${change.type === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                  {change.value}
                </span>
              </div>
            )}
          </div>
          <div className={`p-3 rounded-lg ${className.includes('bg-') ? 'bg-white/50' : 'bg-muted/50'}`}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  )

  if (loading) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Head Office Accounts</h1>
            <p className="text-muted-foreground">Loading financial insights...</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error || !stats) {
    return (
      <div className="space-y-6 p-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-red-600" />
              <div>
                <p className="font-medium text-red-900">Failed to load dashboard</p>
                <p className="text-sm text-red-700 mt-1">{error || "Unable to fetch financial data"}</p>
              </div>
            </div>
            <Button onClick={fetchDashboardStats} className="mt-4" variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const conversionRate = stats.totalEstimates > 0 
    ? Math.round((stats.totalInvoices / stats.totalEstimates) * 100)
    : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Head Office Accounts</h1>
          <p className="text-muted-foreground">
            Comprehensive financial insights, estimates, invoices & payment analytics
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={fetchDashboardStats}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Link href="/dashboard/invoices/raise">
            <Button>
              <FileText className="h-4 w-4 mr-2" />
              Raise Invoice
            </Button>
          </Link>
        </div>
      </div>

      {/* Key Metrics Overview */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">
            <BarChart3 className="h-4 w-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="estimates">
            <FileCheck className="h-4 w-4 mr-2" />
            Estimates
          </TabsTrigger>
          <TabsTrigger value="invoices">
            <Receipt className="h-4 w-4 mr-2" />
            Invoices
          </TabsTrigger>
          <TabsTrigger value="payments">
            <Wallet className="h-4 w-4 mr-2" />
            Payments
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Primary Stats */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Total Revenue"
              value={`GHS ${stats.totalInvoiceAmount.toLocaleString()}`}
              icon={DollarSign}
              trend="Total invoiced amount"
              className="bg-green-50 border-green-200"
            />
            <StatCard
              title="Collected"
              value={`GHS ${stats.totalPaidAmount.toLocaleString()}`}
              icon={CheckCircle}
              trend={`${stats.collectionRate}% collection rate`}
              className="bg-blue-50 border-blue-200"
            />
            <StatCard
              title="Outstanding"
              value={`GHS ${stats.outstandingAmount.toLocaleString()}`}
              icon={Clock}
              trend="Pending payments"
              className="bg-yellow-50 border-yellow-200"
            />
            <StatCard
              title="Conversion Rate"
              value={`${conversionRate}%`}
              icon={TrendingUp}
              trend={`${stats.totalInvoices} of ${stats.totalEstimates} estimates`}
              className="bg-purple-50 border-purple-200"
            />
          </div>

          {/* JCR Estimates Ready for Invoicing - Prominent Alert */}
          {stats.estimatesWithJCR > 0 && (
            <Card className="border-2 border-purple-500 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-950/30 dark:to-blue-950/30">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-purple-600 rounded-full">
                      <FileCheck className="h-8 w-8 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">JCR Estimates Ready for Invoicing</p>
                      <p className="text-3xl font-bold text-purple-700 dark:text-purple-400">{stats.estimatesWithJCR}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Final estimates with JCR numbers • Ready to generate invoices
                      </p>
                    </div>
                  </div>
                  <Link href="/dashboard/invoices/raise?filter=jcr">
                    <Button size="lg" className="bg-purple-600 hover:bg-purple-700">
                      <Receipt className="h-5 w-5 mr-2" />
                      Raise Invoices
                      <ArrowUpRight className="h-4 w-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Secondary Stats */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Total Estimates</p>
                    <p className="text-2xl font-bold">{stats.totalEstimates}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {stats.estimatesWithJCR} with JCR
                    </p>
                  </div>
                  <FileCheck className="h-6 w-6 text-purple-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Total Invoices</p>
                    <p className="text-2xl font-bold">{stats.totalInvoices}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {stats.paidInvoices} paid
                    </p>
                  </div>
                  <Receipt className="h-6 w-6 text-blue-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Pending</p>
                    <p className="text-2xl font-bold">{stats.pendingInvoices}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Awaiting payment
                    </p>
                  </div>
                  <Clock className="h-6 w-6 text-yellow-600" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-red-50 border-red-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Overdue</p>
                    <p className="text-2xl font-bold text-red-700">{stats.overdueInvoices}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Require attention
                    </p>
                  </div>
                  <AlertCircle className="h-6 w-6 text-red-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Revenue Trends Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Revenue Trends (12 Months)
              </CardTitle>
              <CardDescription>Monthly invoiced, collected and outstanding amounts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {stats.revenueData.slice(-6).map((data, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{data.month}</span>
                      <div className="flex gap-4 text-xs">
                        <span className="text-blue-600">Invoiced: GHS {data.invoiced.toLocaleString()}</span>
                        <span className="text-green-600">Collected: GHS {data.collected.toLocaleString()}</span>
                        <span className="text-yellow-600">Outstanding: GHS {data.outstanding.toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="relative h-8 flex gap-1">
                      <div 
                        className="bg-blue-500 rounded-l h-full flex items-center justify-center text-xs text-white font-medium"
                        style={{ width: `${data.invoiced > 0 ? (data.invoiced / Math.max(...stats.revenueData.map(d => d.invoiced))) * 100 : 0}%` }}
                      />
                      <div 
                        className="bg-green-500 h-full flex items-center justify-center text-xs text-white font-medium"
                        style={{ width: `${data.collected > 0 ? (data.collected / Math.max(...stats.revenueData.map(d => d.invoiced))) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Invoice Aging & Top Clients */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5" />
                  Invoice Aging Analysis
                </CardTitle>
                <CardDescription>Outstanding invoices by age</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {stats.invoiceAging.map((aging, index) => {
                    const maxAmount = Math.max(...stats.invoiceAging.map(a => a.amount))
                    const percentage = maxAmount > 0 ? (aging.amount / maxAmount) * 100 : 0
                    
                    return (
                      <div key={index} className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">{aging.period}</span>
                          <span className="text-muted-foreground">GHS {aging.amount.toLocaleString()}</span>
                        </div>
                        <Progress value={percentage} className="h-2" />
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Top Clients by Revenue
                </CardTitle>
                <CardDescription>Highest revenue generating clients</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.topClients.slice(0, 5).map((client, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-sm">
                          {index + 1}
                        </div>
                        <span className="font-medium">{client.name}</span>
                      </div>
                      <span className="text-sm font-semibold text-green-600">
                        GHS {client.revenue.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Estimates Tab */}
        <TabsContent value="estimates" className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-purple-50 border-purple-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Total Estimates</p>
                    <p className="text-3xl font-bold">{stats.totalEstimates}</p>
                    <p className="text-xs text-muted-foreground mt-1">All time</p>
                  </div>
                  <FileCheck className="h-8 w-8 text-purple-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Draft Estimates</p>
                    <p className="text-3xl font-bold">{stats.draftEstimates}</p>
                    <p className="text-xs text-muted-foreground mt-1">Pending approval</p>
                  </div>
                  <Clock className="h-8 w-8 text-gray-600" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-green-50 border-green-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Approved</p>
                    <p className="text-3xl font-bold">{stats.approvedEstimates}</p>
                    <p className="text-xs text-muted-foreground mt-1">Ready for invoicing</p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">With JCR</p>
                    <p className="text-3xl font-bold">{stats.estimatesWithJCR}</p>
                    <p className="text-xs text-muted-foreground mt-1">Final estimates</p>
                  </div>
                  <FileText className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Estimate Value Breakdown</CardTitle>
              <CardDescription>Total value of estimates generated</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                  <span className="font-medium">Total Estimate Value</span>
                  <span className="text-2xl font-bold text-purple-600">
                    GHS {stats.totalEstimateValue.toLocaleString()}
                  </span>
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground mb-1">Conversion Rate</p>
                    <p className="text-xl font-bold">{conversionRate}%</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {stats.totalInvoices} / {stats.totalEstimates} estimates
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground mb-1">Avg Estimate Value</p>
                    <p className="text-xl font-bold">
                      GHS {stats.totalEstimates > 0 ? Math.round(stats.totalEstimateValue / stats.totalEstimates).toLocaleString() : 0}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Per estimate</p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground mb-1">JCR Rate</p>
                    <p className="text-xl font-bold">
                      {stats.totalEstimates > 0 ? Math.round((stats.estimatesWithJCR / stats.totalEstimates) * 100) : 0}%
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Completed estimates</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* JCR Estimates Action Card */}
          {stats.estimatesWithJCR > 0 && (
            <Card className="border-2 border-purple-500 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950/30 dark:to-purple-900/30">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-purple-600 rounded-full">
                    <FileCheck className="h-10 w-10 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-2xl font-bold text-purple-700 dark:text-purple-400 mb-1">
                      {stats.estimatesWithJCR} Estimates Ready
                    </p>
                    <p className="text-sm text-muted-foreground mb-3">
                      These estimates have JCR numbers and are ready for invoice generation
                    </p>
                    <Link href="/dashboard/invoices/raise?filter=jcr">
                      <Button className="bg-purple-600 hover:bg-purple-700">
                        <Receipt className="h-4 w-4 mr-2" />
                        Generate Invoices from JCR Estimates
                        <ArrowUpRight className="h-4 w-4 ml-2" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Estimate Status Distribution</CardTitle>
                <CardDescription>Breakdown by status</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-gray-400"></div>
                    <span className="text-sm">Draft</span>
                  </div>
                  <span className="font-semibold">{stats.draftEstimates}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span className="text-sm">Approved</span>
                  </div>
                  <span className="font-semibold">{stats.approvedEstimates}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                    <span className="text-sm">With JCR</span>
                  </div>
                  <span className="font-semibold">{stats.estimatesWithJCR}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Estimate management</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/dashboard/invoices/raise?filter=jcr">
                  <Button className="w-full justify-start bg-purple-600 hover:bg-purple-700 text-white">
                    <Receipt className="h-4 w-4 mr-2" />
                    Raise Invoices (JCR Estimates)
                  </Button>
                </Link>
                <Link href="/dashboard/estimates">
                  <Button className="w-full justify-start" variant="outline">
                    <FileCheck className="h-4 w-4 mr-2" />
                    View All Estimates
                  </Button>
                </Link>
                <Link href="/dashboard/estimates?status=draft">
                  <Button className="w-full justify-start" variant="outline">
                    <Clock className="h-4 w-4 mr-2" />
                    Review Draft Estimates
                  </Button>
                </Link>
                <Link href="/dashboard/estimates?status=approved">
                  <Button className="w-full justify-start" variant="outline">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Approved Estimates
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Total Invoices</p>
                    <p className="text-3xl font-bold">{stats.totalInvoices}</p>
                    <p className="text-xs text-muted-foreground mt-1">All time</p>
                  </div>
                  <Receipt className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-green-50 border-green-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Paid Invoices</p>
                    <p className="text-3xl font-bold">{stats.paidInvoices}</p>
                    <p className="text-xs text-muted-foreground mt-1">Payments received</p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-yellow-50 border-yellow-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Pending</p>
                    <p className="text-3xl font-bold">{stats.pendingInvoices}</p>
                    <p className="text-xs text-muted-foreground mt-1">Awaiting payment</p>
                  </div>
                  <Clock className="h-8 w-8 text-yellow-600" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-red-50 border-red-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Overdue</p>
                    <p className="text-3xl font-bold">{stats.overdueInvoices}</p>
                    <p className="text-xs text-muted-foreground mt-1">Require action</p>
                  </div>
                  <AlertCircle className="h-8 w-8 text-red-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Invoice Value Summary</CardTitle>
              <CardDescription>Total invoice amounts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border border-blue-200">
                  <p className="text-sm text-muted-foreground mb-1">Total Invoiced</p>
                  <p className="text-3xl font-bold text-blue-700">
                    GHS {stats.totalInvoiceAmount.toLocaleString()}
                  </p>
                </div>
                <div className="p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-lg border border-green-200">
                  <p className="text-sm text-muted-foreground mb-1">Average Invoice</p>
                  <p className="text-3xl font-bold text-green-700">
                    GHS {stats.totalInvoices > 0 ? Math.round(stats.totalInvoiceAmount / stats.totalInvoices).toLocaleString() : 0}
                  </p>
                </div>
                <div className="p-6 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg border border-purple-200">
                  <p className="text-sm text-muted-foreground mb-1">Pending Value</p>
                  <p className="text-3xl font-bold text-purple-700">
                    GHS {stats.outstandingAmount.toLocaleString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Invoice Status</CardTitle>
                <CardDescription>Distribution by payment status</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {stats.paymentStatusData.map((status, index) => {
                  const percentage = stats.totalInvoices > 0 ? (status.count / stats.totalInvoices) * 100 : 0
                  const colors = {
                    'Paid': 'bg-green-500',
                    'Pending': 'bg-yellow-500',
                    'Overdue': 'bg-red-500'
                  }
                  
                  return (
                    <div key={index} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{status.status}</span>
                        <span className="text-muted-foreground">{status.count} ({Math.round(percentage)}%)</span>
                      </div>
                      <Progress value={percentage} className={`h-2 ${colors[status.status as keyof typeof colors]}`} />
                    </div>
                  )
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Invoice management</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/dashboard/invoices/raise">
                  <Button className="w-full justify-start">
                    <FileText className="h-4 w-4 mr-2" />
                    Raise New Invoice
                  </Button>
                </Link>
                <Link href="/dashboard/invoices">
                  <Button className="w-full justify-start" variant="outline">
                    <Receipt className="h-4 w-4 mr-2" />
                    View All Invoices
                  </Button>
                </Link>
                <Link href="/dashboard/invoices?status=overdue">
                  <Button className="w-full justify-start" variant="outline">
                    <AlertCircle className="h-4 w-4 mr-2" />
                    Overdue Invoices
                  </Button>
                </Link>
                <Link href="/dashboard/payment-reminders">
                  <Button className="w-full justify-start" variant="outline">
                    <Calendar className="h-4 w-4 mr-2" />
                    Send Reminders
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments" className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="bg-green-50 border-green-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Total Collected</p>
                    <p className="text-3xl font-bold text-green-700">
                      GHS {stats.totalPaidAmount.toLocaleString()}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">{stats.totalPayments} payments</p>
                  </div>
                  <Wallet className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-yellow-50 border-yellow-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Outstanding</p>
                    <p className="text-3xl font-bold text-yellow-700">
                      GHS {stats.outstandingAmount.toLocaleString()}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Pending collection</p>
                  </div>
                  <Clock className="h-8 w-8 text-yellow-600" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Collection Rate</p>
                    <p className="text-3xl font-bold text-blue-700">{stats.collectionRate}%</p>
                    <p className="text-xs text-muted-foreground mt-1">Payment efficiency</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Payment Performance</CardTitle>
              <CardDescription>Collection vs Outstanding analysis</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">Total Invoiced</span>
                    <span className="text-muted-foreground">GHS {stats.totalInvoiceAmount.toLocaleString()}</span>
                  </div>
                  <div className="relative h-8 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="absolute top-0 left-0 h-full bg-green-500 flex items-center justify-center text-xs text-white font-medium"
                      style={{ width: `${stats.collectionRate}%` }}
                    >
                      Collected: {stats.collectionRate}%
                    </div>
                    <div 
                      className="absolute top-0 h-full bg-yellow-500 flex items-center justify-center text-xs text-white font-medium"
                      style={{ 
                        left: `${stats.collectionRate}%`,
                        width: `${100 - stats.collectionRate}%` 
                      }}
                    >
                      Outstanding: {100 - stats.collectionRate}%
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-sm text-muted-foreground mb-2">Collected Amount</p>
                    <p className="text-2xl font-bold text-green-700">
                      GHS {stats.totalPaidAmount.toLocaleString()}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {stats.paidInvoices} paid invoices
                    </p>
                  </div>
                  <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                    <p className="text-sm text-muted-foreground mb-2">Outstanding Amount</p>
                    <p className="text-2xl font-bold text-yellow-700">
                      GHS {stats.outstandingAmount.toLocaleString()}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {stats.pendingInvoices + stats.overdueInvoices} unpaid invoices
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Last 7 days</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Receipt className="h-5 w-5 text-blue-600" />
                      <span className="font-medium">New Invoices</span>
                    </div>
                    <span className="text-2xl font-bold text-blue-600">{stats.recentInvoices}</span>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-medium">Payments Received</span>
                    </div>
                    <span className="text-2xl font-bold text-green-600">{stats.recentPayments}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Payment management</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/dashboard/payment-summary">
                  <Button className="w-full justify-start" variant="outline">
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Payment Summary
                  </Button>
                </Link>
                <Link href="/dashboard/payments/receipts">
                  <Button className="w-full justify-start" variant="outline">
                    <Receipt className="h-4 w-4 mr-2" />
                    Payment Receipts
                  </Button>
                </Link>
                <Link href="/dashboard/payment-reminders">
                  <Button className="w-full justify-start" variant="outline">
                    <Calendar className="h-4 w-4 mr-2" />
                    Payment Reminders
                  </Button>
                </Link>
                <Button className="w-full justify-start" variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Export Payment Report
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
