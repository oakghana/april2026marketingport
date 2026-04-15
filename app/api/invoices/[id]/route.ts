import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()

    // Fetch invoice with all related data
    const { data: invoice, error } = await supabase
      .from("invoices")
      .select(`
        *,
        client:clients(name, email, phone, address),
        estimate:estimates_table(estimate_number, jcr_number, location_id, locations!estimates_table_location_id_fkey(name, region))
      `)
      .eq("id", id)
      .single()

    if (error || !invoice) {
      console.error("[v0] Error fetching invoice:", error)
      return NextResponse.json({ success: false, error: error?.message || "Invoice not found" }, { status: 404 })
    }

    // Calculate paid_amount from payments table (not stored on invoice)
    const { data: payments } = await supabase
      .from("payments")
      .select("amount")
      .eq("invoice_id", id)
    
    const paid_amount = payments?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0

    // Calculate subtotal from line_items JSONB field
    let subtotal = invoice.subtotal || 0
    if (invoice.line_items && Array.isArray(invoice.line_items) && invoice.line_items.length > 0) {
      subtotal = invoice.line_items.reduce((sum: number, item: any) => {
        const quantity = parseFloat(item.quantity) || 0
        const rate = parseFloat(item.rate) || 0
        return sum + (quantity * rate)
      }, 0)
    }

    // Fetch prepared_by user if the column exists
    let prepared_by_name = 'N/A'
    if (invoice.prepared_by) {
      const { data: preparedByUser } = await supabase
        .from("user_profiles")
        .select("first_name, last_name")
        .eq("id", invoice.prepared_by)
        .single()
      
      if (preparedByUser) {
        prepared_by_name = `${preparedByUser.first_name || ''} ${preparedByUser.last_name || ''}`.trim() || 'N/A'
      }
    }

    // Line items are stored in the JSONB line_items column
    // Return the invoice with line_items from the JSONB field, calculated paid_amount, subtotal, and prepared_by name
    return NextResponse.json({ 
      success: true, 
      invoice: { 
        ...invoice, 
        paid_amount,
        subtotal,
        prepared_by_name
      } 
    })
  } catch (error: any) {
    console.error("[v0] Error in invoice fetch:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const supabase = getSupabaseAdminClient()

    const { data, error } = await supabase.from("invoices").update(body).eq("id", id).select().single()

    if (error) {
      console.error("[v0] Error updating invoice:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error("[v0] Error in invoice update:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()

    const { error } = await supabase.from("invoices").delete().eq("id", id)

    if (error) {
      console.error("[v0] Error deleting invoice:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[v0] Error in invoice deletion:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
