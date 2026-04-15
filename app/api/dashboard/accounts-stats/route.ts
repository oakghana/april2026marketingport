import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const supabase = getSupabaseAdminClient()

    const [invoicesResult, paymentsResult] = await Promise.all([
      supabase.from("invoices").select("id, status, total_amount", { count: "exact" }),
      supabase.from("payments").select("amount"),
    ])

    const totalInvoices = invoicesResult.count || 0
    const pendingPayments =
      invoicesResult.data?.filter((i) => i.status === "sent" || i.status === "pending").length || 0
    const overdueInvoices = invoicesResult.data?.filter((i) => i.status === "overdue").length || 0
    const totalRevenue = paymentsResult.data?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0

    return NextResponse.json({
      totalInvoices,
      pendingPayments,
      totalRevenue,
      overdueInvoices,
    })
  } catch (error) {
    console.error("Error fetching accounts stats:", error)
    return NextResponse.json({ error: "Failed to fetch statistics" }, { status: 500 })
  }
}
