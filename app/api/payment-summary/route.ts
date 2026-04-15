import { type NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"
import { calculateInvoiceTotals, roundCurrency } from "@/lib/payment-calculations"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const fromDate = searchParams.get("from")
    const toDate = searchParams.get("to")

  const supabase = await createClient()
  const adminSupabase = getSupabaseAdminClient()

    // Get current user
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile with role and location
    const { data: userProfile, error: profileError } = await adminSupabase
      .from("user_profiles")
      .select(`
        id, 
        location_id,
        role_id,
        roles!user_profiles_role_id_fkey(name),
        locations!user_profiles_location_id_fkey(type, name)
      `)
      .eq("id", authUser.id)
      .single()

    if (!userProfile || profileError) {
      console.error("[Payment Summary API] User profile error:", profileError)
      return NextResponse.json({ 
        error: "User profile not found or incomplete. Please ensure your profile has a role and location assigned." 
      }, { status: 404 })
    }

    // Determine scope: regional accounts should see only their location's data
    const roleName = (userProfile as any).roles?.name || ""
    const locationType = (userProfile as any).locations?.type || ""
    const isHeadOffice = (locationType || "").toLowerCase().includes("head") || ["admin","director","accounts-head-office"].includes(roleName)

    // Build the query to get invoices with related data (use admin client to avoid RLS 42501)
    let query = adminSupabase
      .from("invoices")
      .select(`
        id,
        invoice_number,
        created_at,
        status,
        total_amount,
        subtotal,
        line_items,
        discount_percentage,
        discount_amount,
        commission_percentage,
        commission_amount,
        client_id,
        estimate_id,
        clients!invoices_client_id_fkey (
          name,
          address
        ),
        estimates_table!invoices_estimate_id_fkey (
          estimate_number,
          jcr_number,
          total_amount,
          location_id,
          locations!estimates_table_location_id_fkey (
            name,
            region
          )
        ),
        payments (
          id,
          payment_number,
          amount_paid,
          payment_date,
          status
        )
      `)
      .order("created_at", { ascending: false })

    // Regional filter - filter through estimate's location
    if (!isHeadOffice && userProfile.location_id) {
      query = query.eq("estimates_table.location_id", userProfile.location_id)
    }

    // Apply date filters if provided
    if (fromDate) {
      query = query.gte("created_at", fromDate)
    }
    if (toDate) {
      query = query.lte("created_at", toDate)
    }

  const { data: invoices, error } = await query

    if (error) {
      console.error("[v0] Error fetching payment summary:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Transform the data to match the expected format
    const summaryData =
      invoices?.map((invoice: any) => {
        const hasPayment = invoice.payments && invoice.payments.length > 0
        
        // Get estimate amount and compute the canonical invoice total
        const estimateAmount = roundCurrency(invoice.estimates_table?.total_amount || 0)
        const invoiceAmount = calculateInvoiceTotals(invoice).totalInclusive || roundCurrency(invoice.total_amount || 0)
        
        // Sum ALL payments for this invoice (handles multiple/subsequent payments)
        const paymentAmount = hasPayment 
          ? roundCurrency(invoice.payments.reduce((sum: number, p: any) => sum + Number(p.amount_paid || 0), 0))
          : 0
        
        // Calculate difference (outstanding balance: invoice amount - total payments made)
        const difference = roundCurrency(Math.max(0, invoiceAmount - paymentAmount))
        
        // Get location from estimate
        const location = invoice.estimates_table?.locations
        const regionBy = location ? `${location.name}${location.region ? ', ' + location.region : ''}` : "N/A"
        
        // Determine status based on payment status
        let status = "INVOICE RAISED"
        if (hasPayment) {
          if (difference === 0) {
            status = "PAYMENT EFFECTED"
          } else if (paymentAmount > 0) {
            status = "PARTIALLY PAID"
          } else {
            status = "INVOICE RAISED AND SENT TO CLIENT"
          }
        } else if (invoice.status === "sent") {
          status = "INVOICE RAISED AND SENT TO CLIENT"
        }
        
        // Get most recent payment date
        const latestPayment = hasPayment 
          ? invoice.payments.sort((a: any, b: any) => 
              new Date(b.payment_date).getTime() - new Date(a.payment_date).getTime()
            )[0]
          : null

        return {
          invoiceId: invoice.invoice_number,
          date: new Date(invoice.created_at).toLocaleDateString("en-GB"),
          client: invoice.clients?.name || "Unknown Client",
          status: status,
          estimateAmount: estimateAmount,
          invoiceAmount: invoiceAmount,
          payment: paymentAmount,
          difference: difference,
          regionBy: regionBy,
          estimateNumber: invoice.estimates_table?.estimate_number || null,
          jcrNumber: invoice.estimates_table?.jcr_number || null,
          paymentDate: latestPayment?.payment_date,
          paymentCount: invoice.payments?.length || 0,
        }
      }) || []

    return NextResponse.json({ data: summaryData })
  } catch (error: any) {
    console.error("[v0] Error in payment summary API:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}
