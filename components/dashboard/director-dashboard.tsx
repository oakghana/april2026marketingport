"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckSquare, FileText, DollarSign, AlertCircle, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { getPaymentSummary, getInvoices } from "@/lib/supabase/queries"

export function DirectorDashboard() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalRevenue: 0,
    pendingRevenue: 0,
    completedPayments: 0,
    pendingPayments: 0,
    paidInvoices: 0,
    overdueInvoices: 0,
    recentPayments: [] as any[],
  })

  useEffect(() => {
    async function fetchData() {
      try {
        const [paymentSummary, invoices] = await Promise.all([getPaymentSummary(), getInvoices()])

        const paidInvoices = invoices.filter((inv) => inv.payment_status === "paid").length
        const overdueInvoices = invoices.filter((inv) => inv.payment_status === "overdue").length

        setStats({
          totalRevenue: paymentSummary?.completedRevenue || 0,
          pendingRevenue: paymentSummary?.pendingRevenue || 0,
          completedPayments: paymentSummary?.completedPayments || 0,
          pendingPayments: paymentSummary?.pendingPayments || 0,
          paidInvoices,
          overdueInvoices,
          recentPayments: paymentSummary?.recentPayments || [],
        })
      } catch (error) {
        console.error("[v0] Error fetching director dashboard data:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Director Dashboard</h1>
        <p className="text-muted-foreground mt-1">Executive oversight and payment summary</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle>
            <DollarSign className="h-5 w-5 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">GHS {stats.totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">From completed payments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Revenue</CardTitle>
            <AlertCircle className="h-5 w-5 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">GHS {stats.pendingRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">{stats.pendingPayments} pending payments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Paid Invoices</CardTitle>
            <CheckSquare className="h-5 w-5 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats.paidInvoices}</div>
            <p className="text-xs text-muted-foreground mt-1">Successfully completed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Overdue Invoices</CardTitle>
            <FileText className="h-5 w-5 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats.overdueInvoices}</div>
            <p className="text-xs text-muted-foreground mt-1">Requires attention</p>
          </CardContent>
        </Card>
      </div>

      {/* Payment Summary Table */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Payment Activity</CardTitle>
          <CardDescription>Latest payments across all locations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Client</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Invoice No.</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Location</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Amount</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Action</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentPayments.map((payment, index) => (
                  <tr key={payment.id} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                    <td className="px-4 py-3 text-sm text-gray-700">{payment.date}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{payment.clientName}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{payment.invoiceNumber}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{payment.location}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-700">
                      GHS {payment.amount.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          payment.status === "completed"
                            ? "default"
                            : payment.status === "pending"
                              ? "secondary"
                              : "outline"
                        }
                      >
                        {payment.status.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/payments/${payment.id}`}>
                        <Button variant="outline" size="sm">
                          View Details
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Link href="/dashboard/payments">
            <Button variant="outline" className="w-full mt-4 bg-transparent">
              View All Payments
            </Button>
          </Link>
        </CardContent>
      </Card>

      {/* Regional Performance */}
      <Card>
        <CardHeader>
          <CardTitle>Regional Performance</CardTitle>
          <CardDescription>Payment activity by region</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {["Greater Accra", "Ashanti", "Eastern", "Western"].map((region) => {
              const regionPayments = stats.recentPayments.filter((p) => p.region === region)
              const regionTotal = regionPayments.reduce((sum, p) => sum + p.amount, 0)
              const percentage = stats.totalRevenue > 0 ? (regionTotal / stats.totalRevenue) * 100 : 0

              return (
                <div key={region} className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">{region}</span>
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-32 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: `${percentage}%` }} />
                    </div>
                    <span className="text-sm text-muted-foreground w-24 text-right">
                      GHS {regionTotal.toLocaleString()}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
