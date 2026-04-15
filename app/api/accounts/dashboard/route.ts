import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    // Get current user to determine location filtering
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile basics first
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, location_id, role_id")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    // Resolve role and location via separate, reliable queries (avoid complex embed strings)
    const [{ data: role }, { data: location }] = await Promise.all([
      userProfile.role_id
        ? supabase.from("roles").select("name").eq("id", userProfile.role_id).single()
        : Promise.resolve({ data: null as any }),
      userProfile.location_id
        ? supabase.from("locations").select("type").eq("id", userProfile.location_id).single()
        : Promise.resolve({ data: null as any }),
    ])

    const roleName = role?.name || ""
    const locationType = location?.type || ""

    const isRegionalAccount =
      roleName === "Regional Account" || roleName === "regional-account" || roleName === "regional-accounts"
    const isHeadOffice = locationType === "head_office" || ["accounts", "admin", "director"].includes(roleName)
    const userLocationId = userProfile.location_id

    // Build location filter for invoices/payments based on user role
    // Note: location_id is stored in extra JSONB field, so we can't filter directly
    // We'll fetch all invoices and filter in-memory for regional accounts
    const invoiceQuery = supabase.from("invoices").select("total_amount, status, created_at, due_date, extra")

    const { data: allInvoicesRaw } = await invoiceQuery

    // Filter by location if needed (location_id is in extra JSONB)
    let allInvoices = allInvoicesRaw || null
    if (isRegionalAccount && !isHeadOffice && userLocationId && allInvoicesRaw) {
      allInvoices = allInvoicesRaw.filter((inv: any) => inv.extra?.location_id === userLocationId)
    }

    const totalInvoices = allInvoices?.length || 0
    const totalInvoiceAmount = allInvoices?.reduce((sum, inv) => sum + (inv.total_amount || 0), 0) || 0

    // Get payments data - payments table should have amount_paid column
    const { data: allPaymentsRaw, error: paymentsError } = await supabase
      .from("payments")
      .select("amount_paid, status, payment_date, created_at, invoice_id, invoices(extra)")

    if (paymentsError) {
      console.error("[Accounts Dashboard] Error fetching payments:", paymentsError)
    }

    console.log("[Accounts Dashboard] Raw payments count:", allPaymentsRaw?.length)

    // Filter by location if needed (location_id is in invoices.extra JSONB)
    let allPayments = allPaymentsRaw || null
    if (isRegionalAccount && !isHeadOffice && userLocationId && allPaymentsRaw) {
      allPayments = allPaymentsRaw.filter((p: any) => p.invoices?.extra?.location_id === userLocationId)
    }

    const totalPayments = allPayments?.length || 0

    // Debug: Log payment statuses
    console.log(
      "[Accounts Dashboard] All payments:",
      allPayments?.map((p) => ({
        status: p.status,
        amount_paid: p.amount_paid,
      })),
    )

    const totalPaidAmount =
      allPayments
        ?.filter((p) => p.status === "completed")
        .reduce((sum, payment) => sum + (payment.amount_paid || 0), 0) || 0

    console.log("[Accounts Dashboard] Total paid amount (completed only):", totalPaidAmount)

    // Calculate outstanding amount
    const outstandingAmount = totalInvoiceAmount - totalPaidAmount

    // Get status breakdown
    const pendingInvoices = allInvoices?.filter((inv) => inv.status === "pending").length || 0
    const paidInvoices = allInvoices?.filter((inv) => inv.status === "paid").length || 0
    const overdueInvoices =
      allInvoices?.filter((inv) => {
        if (inv.status === "overdue") return true
        if (inv.due_date && inv.status !== "paid") {
          return new Date(inv.due_date) < new Date()
        }
        return false
      }).length || 0

    // Calculate collection rate
    const collectionRate = totalInvoiceAmount > 0 ? Math.round((totalPaidAmount / totalInvoiceAmount) * 100) : 0

    // Get monthly revenue and payment trends (last 12 months)
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    const currentDate = new Date()
    const monthlyData: Record<string, { invoiced: number; collected: number; outstanding: number }> = {}

    // Initialize last 12 months
    for (let i = 11; i >= 0; i--) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1)
      const monthKey = `${months[date.getMonth()]} ${String(date.getFullYear()).slice(2)}`
      monthlyData[monthKey] = { invoiced: 0, collected: 0, outstanding: 0 }
    }

    // Aggregate invoice amounts by month
    allInvoices?.forEach((invoice) => {
      const date = new Date(invoice.created_at)
      const monthKey = `${months[date.getMonth()]} ${String(date.getFullYear()).slice(2)}`
      if (monthlyData[monthKey]) {
        monthlyData[monthKey].invoiced += invoice.total_amount || 0
        if (invoice.status !== "paid") {
          monthlyData[monthKey].outstanding += invoice.total_amount || 0
        }
      }
    })

    // Aggregate payment amounts by month
    allPayments?.forEach((payment) => {
      if (payment.status === "completed" && payment.payment_date) {
        const date = new Date(payment.payment_date)
        const monthKey = `${months[date.getMonth()]} ${String(date.getFullYear()).slice(2)}`
        if (monthlyData[monthKey]) {
          monthlyData[monthKey].collected += payment.amount_paid || 0
        }
      }
    })

    const revenueData = Object.entries(monthlyData).map(([month, data]) => ({
      month,
      invoiced: Math.round(data.invoiced),
      collected: Math.round(data.collected),
      outstanding: Math.round(data.outstanding),
    }))

    // Invoice aging analysis (0-30, 31-60, 61-90, 90+ days)
    const today = new Date()
    const agingData = {
      current: 0, // 0-30 days
      days30: 0, // 31-60 days
      days60: 0, // 61-90 days
      days90Plus: 0, // 90+ days
    }

    allInvoices?.forEach((invoice) => {
      if (invoice.status !== "paid" && invoice.created_at) {
        const invoiceDate = new Date(invoice.created_at)
        const daysDiff = Math.floor((today.getTime() - invoiceDate.getTime()) / (1000 * 60 * 60 * 24))
        const amount = invoice.total_amount || 0

        if (daysDiff <= 30) agingData.current += amount
        else if (daysDiff <= 60) agingData.days30 += amount
        else if (daysDiff <= 90) agingData.days60 += amount
        else agingData.days90Plus += amount
      }
    })

    const invoiceAging = [
      { period: "0-30 days", amount: Math.round(agingData.current) },
      { period: "31-60 days", amount: Math.round(agingData.days30) },
      { period: "61-90 days", amount: Math.round(agingData.days60) },
      { period: "90+ days", amount: Math.round(agingData.days90Plus) },
    ]

    // Payment status breakdown
    const paymentStatusData = [
      { status: "Paid", count: paidInvoices },
      { status: "Pending", count: pendingInvoices },
      { status: "Overdue", count: overdueInvoices },
    ]

    // Top clients by revenue - filter by location
    const clientRevenueQuery = supabase.from("invoices").select("client_id, total_amount, extra, clients(name)")

    const { data: clientRevenueRaw } = await clientRevenueQuery

    // Filter by location if needed (location_id is in extra JSONB)
    let clientRevenue: any[] = clientRevenueRaw || []
    if (isRegionalAccount && !isHeadOffice && userLocationId && clientRevenueRaw) {
      clientRevenue = clientRevenueRaw.filter((inv: any) => inv.extra?.location_id === userLocationId)
    }

    const clientTotals: Record<string, { name: string; amount: number }> = {}

    clientRevenue.forEach((invoice: any) => {
      const clientId = invoice.client_id
      const clientName = invoice.clients?.name || "Unknown Client"
      const amount = invoice.total_amount || 0

      if (!clientTotals[clientId]) {
        clientTotals[clientId] = { name: clientName, amount: 0 }
      }
      clientTotals[clientId].amount += amount
    })

    const topClients = Object.values(clientTotals)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10)
      .map((client) => ({
        name: client.name,
        revenue: Math.round(client.amount),
      }))

    // Recent activity (last 7 days) - filter by location
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const recentInvoicesQuery = supabase
      .from("invoices")
      .select("extra", { count: "exact" })
      .gte("created_at", sevenDaysAgo.toISOString())

    const { data: recentInvoicesData, count: recentInvoicesCount } = await recentInvoicesQuery

    // Filter by location if needed
    let recentInvoices = recentInvoicesCount || 0
    if (isRegionalAccount && !isHeadOffice && userLocationId) {
      recentInvoices = recentInvoicesData?.filter((inv: any) => inv.extra?.location_id === userLocationId).length || 0
    }

    const recentPaymentsQuery = supabase
      .from("payments")
      .select("*, invoices!inner(extra)", { count: "exact" })
      .gte("created_at", sevenDaysAgo.toISOString())

    const { data: recentPaymentsData, count: recentPaymentsCount } = await recentPaymentsQuery

    // Filter by location if needed
    let recentPayments = recentPaymentsCount || 0
    if (isRegionalAccount && !isHeadOffice && userLocationId) {
      recentPayments =
        recentPaymentsData?.filter((p: any) => p.invoices?.extra?.location_id === userLocationId).length || 0
    }

    return NextResponse.json({
      // Summary metrics
      totalInvoices,
      totalInvoiceAmount: Math.round(totalInvoiceAmount),
      totalPayments,
      totalPaidAmount: Math.round(totalPaidAmount),
      outstandingAmount: Math.round(outstandingAmount),
      collectionRate,

      // Status counts
      pendingInvoices,
      paidInvoices,
      overdueInvoices,

      // Charts data
      revenueData,
      invoiceAging,
      paymentStatusData,
      topClients,

      // Recent activity
      recentInvoices: recentInvoices || 0,
      recentPayments: recentPayments || 0,
    })
  } catch (error: any) {
    console.error("[v0] Error in accounts dashboard:", error)
    return NextResponse.json({ error: "Failed to fetch dashboard data" }, { status: 500 })
  }
}
