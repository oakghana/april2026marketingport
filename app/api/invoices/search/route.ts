import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const invoiceNumber = searchParams.get("invoice_number")

    if (!invoiceNumber) {
      return NextResponse.json({ error: "Invoice number is required" }, { status: 400 })
    }

    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    // Get current user for authorization
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile to check role and location
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, location_id, role_id")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    // Resolve role and location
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
    
    const isRegionalAccount = roleName === "Regional Account" || roleName === "regional-account" || roleName === "regional-accounts"
    const isHeadOffice =
      locationType === "head_office" ||
      ["accounts", "admin", "director", "accounts-head-office"].includes(roleName)
    const userLocationId = userProfile.location_id

    // Search for invoice by invoice number
    const { data: invoice, error: invoiceError } = await supabase
      .from("invoices")
      .select(`
        id,
        invoice_number,
        total_amount,
        status,
        due_date,
        created_at,
        extra,
        client_id,
        estimate_id,
        clients (
          id,
          name,
          email,
          phone
        )
      `)
      .eq("invoice_number", invoiceNumber)
      .single()

    if (invoiceError || !invoice) {
      return NextResponse.json({ success: false, error: "Invoice not found" }, { status: 404 })
    }

    // Check location permission for regional accounts
    if (isRegionalAccount && !isHeadOffice) {
      const invoiceLocationId = invoice.extra?.location_id
      if (invoiceLocationId !== userLocationId) {
        return NextResponse.json({ error: "Access denied - invoice from different location" }, { status: 403 })
      }
    }

    // Get estimate details if available
    let estimateData = null
    if (invoice.estimate_id) {
      const { data: estimate } = await supabase
        .from("estimates_table")
        .select("estimate_number, jcr_number")
        .eq("id", invoice.estimate_id)
        .single()
      
      estimateData = estimate
    }

    // Get total payments for this invoice
    const { data: payments } = await supabase
      .from("payments")
      .select("amount_paid, status")
      .eq("invoice_id", invoice.id)

    const totalPaid = payments
      ?.filter((p) => p.status === "completed")
      .reduce((sum, p) => sum + (p.amount_paid || 0), 0) || 0

    const outstandingAmount = invoice.total_amount - totalPaid

    return NextResponse.json({
      success: true,
      invoice: {
        id: invoice.id,
        invoice_number: invoice.invoice_number,
        total_amount: invoice.total_amount,
        status: invoice.status,
        due_date: invoice.due_date,
        created_at: invoice.created_at,
        client: invoice.clients,
        estimate: estimateData,
        totalPaid,
        outstandingAmount,
      },
    })
  } catch (error: any) {
    console.error("[Invoice Search] Error:", error)
    return NextResponse.json({ error: "Failed to search invoice" }, { status: 500 })
  }
}
