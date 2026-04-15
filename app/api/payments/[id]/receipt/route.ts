import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { calculateInvoiceTotals, roundCurrency } from "@/lib/payment-calculations"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()

    // Fetch payment with all related data for receipt
    const { data: payment, error } = await supabase
      .from("payments")
      .select(`
        *
      `)
      .eq("id", id)
      .single()

    if (error || !payment) {
      console.error("[Payment Receipt API] Error fetching payment:", error)
      return NextResponse.json({ 
        success: false, 
        error: error?.message || "Payment not found" 
      }, { status: 404 })
    }

    // Fetch invoice separately
    let invoiceData = null
    if (payment.invoice_id) {
      const { data: invoice } = await supabase
        .from("invoices")
        .select(`
          id,
          invoice_number,
          invoice_date,
          total_amount,
          subtotal,
          due_date,
          status,
          created_at,
          line_items,
          discount_percentage,
          discount_amount,
          commission_percentage,
          commission_amount,
          client_id,
          client_name,
          extra,
          estimate_id
        `)
        .eq("id", payment.invoice_id)
        .single()
      
      invoiceData = invoice
    }

    if (!invoiceData) {
      console.error("[Payment Receipt API] Invoice not found for payment")
      return NextResponse.json({ 
        success: false, 
        error: "Invoice not found for this payment" 
      }, { status: 404 })
    }

    // Fetch client separately
    let clientData = null
    if (invoiceData.client_id) {
      const { data: client } = await supabase
        .from("clients")
        .select("id, name, email, phone, address")
        .eq("id", invoiceData.client_id)
        .single()
      
      clientData = client
    }

    // Fallback to client data from invoice
    if (!clientData) {
      clientData = {
        name: invoiceData.client_name || invoiceData.extra?.client_name || "Unknown Client",
        email: invoiceData.extra?.client_email || "",
        phone: invoiceData.extra?.client_phone || "",
        address: ""
      }
    }

    // Fetch estimate if available
    let estimateData = null
    let locationData = null
    if (invoiceData.estimate_id) {
      const { data: estimate } = await supabase
        .from("estimates_table")
        .select(`
          id,
          estimate_number,
          jcr_number,
          total_amount,
          chemicals_used
        `)
        .eq("id", invoiceData.estimate_id)
        .single()
      
      estimateData = estimate

      // Get location from invoice extra or payment
      const locationId = payment.location_id || invoiceData.extra?.location_id
      if (locationId) {
        const { data: location } = await supabase
          .from("locations")
          .select("id, name, region, address")
          .eq("id", locationId)
          .single()
        
        locationData = location
      }
    }

    // Fetch processed_by user separately
    let processedByUser = null
    if (payment.processed_by) {
      const { data: userData } = await supabase
        .from("user_profiles")
        .select("full_name, email")
        .eq("id", payment.processed_by)
        .single()
      
      processedByUser = userData
    }

    // Get all payments for this invoice to calculate totals
    const { data: allPayments, error: paymentsError } = await supabase
      .from("payments")
      .select("id, amount, amount_paid, payment_date, payment_method")
      .eq("invoice_id", payment.invoice_id)
      .order("payment_date", { ascending: true })

    if (paymentsError) {
      console.error("[Payment Receipt API] Error fetching payments:", paymentsError)
    }

    console.log("[Payment Receipt API] All payments for invoice:", allPayments?.map(p => ({
      id: p.id,
      amount: p.amount,
      amount_paid: p.amount_paid
    })))

    const calculations = calculateInvoiceTotals(invoiceData, estimateData?.chemicals_used)

    // Calculate total paid
    const totalPaid = roundCurrency(allPayments?.reduce((sum, p) => {
      const paymentAmount = Number(p.amount_paid) || Number((p as any).amount) || 0
      return sum + paymentAmount
    }, 0) || 0)
    
    const invoiceTotal = calculations.totalInclusive
    const balance = roundCurrency(Math.max(0, invoiceTotal - totalPaid))
    const paymentAmount = roundCurrency(Number(payment.amount_paid) || Number(payment.amount) || 0)

    console.log("[Payment Receipt API] Calculations:", {
      totalPaid,
      invoiceTotal,
      balance,
      paymentAmount,
      paymentsCount: allPayments?.length || 0
    })

    // Get calculated line items from invoice or fallback estimate data
    const lineItems = calculations.lineItems

    // Build receipt data
    const receiptData = {
      payment: {
        id: payment.id,
        payment_number: payment.payment_number,
        amount: paymentAmount,
        payment_method: payment.payment_method,
        payment_date: payment.payment_date,
        reference_number: payment.reference_number,
        status: payment.status,
        created_at: payment.created_at,
      },
      invoice: {
        id: invoiceData.id,
        invoice_number: invoiceData.invoice_number,
        invoice_date: invoiceData.invoice_date,
        total_amount: invoiceTotal,
        subtotal: invoiceData.subtotal,
        due_date: invoiceData.due_date,
        status: invoiceData.status,
        created_at: invoiceData.created_at,
        line_items: lineItems,
        discount_percentage: invoiceData.discount_percentage || 0,
        discount_amount: invoiceData.discount_amount || 0,
        commission_percentage: invoiceData.commission_percentage || 0,
        commission_amount: invoiceData.commission_amount || 0,
      },
      estimate: {
        estimate_number: estimateData?.estimate_number,
        jcr_number: estimateData?.jcr_number || invoiceData.extra?.jcr_number,
        total_amount: estimateData?.total_amount,
      },
      client: clientData,
      location: locationData || {
        name: "N/A",
        region: "",
        address: "",
      },
      created_by: {
        name: processedByUser?.full_name || "N/A",
        email: processedByUser?.email || "",
        role: "",
      },
      totals: {
        subtotal: calculations.subtotal,
        tax_exclusive: calculations.taxExclusive,
        nhil: calculations.nhil,
        getfund: calculations.getfund,
        vat: calculations.vat,
        total_tax: calculations.totalTax,
        invoice_total: invoiceTotal,
        total_paid: totalPaid,
        this_payment: paymentAmount,
        balance_remaining: balance,
      },
      all_payments: allPayments || [],
    }

    return NextResponse.json({ 
      success: true, 
      receipt: receiptData 
    })
  } catch (error: any) {
    console.error("[Payment Receipt API] Error:", error)
    return NextResponse.json({ 
      success: false, 
      error: error.message || "Internal server error" 
    }, { status: 500 })
  }
}
