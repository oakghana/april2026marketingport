import { NextResponse } from "next/server"
import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase/server"
import { updateWorkflowStatus } from "@/lib/workflow-status"
import { normalizeRoleName } from "@/lib/roles"
import { calculateInvoiceTotals, roundCurrency } from "@/lib/payment-calculations"

export async function GET(request: Request) {
  console.log("[Payments API] GET request received")
  try {
    const { searchParams } = new URL(request.url)
    const invoiceId = searchParams.get("invoice_id")
    console.log("[Payments API] Invoice ID from params:", invoiceId)

    // Get authenticated user
    const sessionSupabase = await getSupabaseServerClient()
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    console.log("[Payments API] Auth user ID:", authUser?.id)

    if (!authUser) {
      console.log("[Payments API] No authenticated user - returning 401")
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const supabase = getSupabaseAdminClient()

    // Get user profile with role and location (specify the exact foreign key relationship)
    const { data: userProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("id, location_id, role:roles(name), location:locations!user_profiles_location_id_fkey(type)")
      .eq("id", authUser.id)
      .single()

    if (profileError) {
      console.error("[Payments API] Error fetching user profile:", profileError)
      return NextResponse.json({ 
        success: false, 
        error: "Failed to fetch user profile", 
        details: profileError.message 
      }, { status: 500 })
    }

    if (!userProfile) {
      console.log("[Payments API] User profile not found")
      return NextResponse.json({ success: false, error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.role as any)?.name || ""
    const normalizedRoleName = normalizeRoleName(roleName)
    const locationType = (userProfile.location as any)?.type || ""
    const normalizedLocationType = String(locationType || "").toLowerCase().replace(/_/g, "-")
    const isHeadOfficeLocation = normalizedLocationType.includes("head-office") || normalizedLocationType.includes("head office")
    const headOfficeRoles = new Set(["accounts", "accounts-head-office", "admin", "director", "hod", "marketing-head"])
    const isHeadOffice = isHeadOfficeLocation || headOfficeRoles.has(normalizedRoleName)
    const isRegionalAccounts = normalizedRoleName === "regional-accounts"
    const userLocationId = userProfile.location_id

    console.log("[Payments API] User context:", { 
      roleName, 
      normalizedRoleName,
      locationType, 
      isHeadOffice,
      isRegionalAccounts, 
      userLocationId 
    })

    // If no invoice_id specified, return all payments with full details for receipts
    if (!invoiceId) {
      console.log("[Payments API] Fetching all payments with full details")
      let query = supabase
        .from("payments")
        .select(`
          *,
          invoice:invoices!payments_invoice_id_fkey(
            id,
            invoice_number, 
            total_amount,
            subtotal,
            line_items,
            discount_percentage,
            discount_amount,
            commission_percentage,
            commission_amount,
            due_date,
            status,
            client_id,
            estimate_id,
            location_id,
            extra,
            client:clients!invoices_client_id_fkey(
              id,
              name, 
              email,
              phone,
              address
            ),
            estimate:estimates_table!invoices_estimate_id_fkey(
              id,
              estimate_number,
              jcr_number,
              location_id,
              target_accounts_type,
              location:locations!estimates_table_location_id_fkey(
                id,
                name,
                region
              )
            )
          )
        `)
        .order("created_at", { ascending: false })

      const { data, error } = await query

      if (error) {
        console.error("[Payments API] Error fetching all payments:", error)
        console.error("[Payments API] Error details:", {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        })
        return NextResponse.json({ 
          success: false, 
          error: error.message,
          details: error.details,
          hint: error.hint 
        }, { status: 500 })
      }

      if (!data) {
        console.log("[Payments API] No payment data returned")
        return NextResponse.json({ success: true, payments: [] })
      }

      console.log("[Payments API] Fetched payments count:", data.length)

      // Filter by location for regional accounts (check invoice location through estimate)
      let filteredPayments = data || []
      if (isRegionalAccounts && userLocationId) {
        filteredPayments = filteredPayments.filter((payment: any) => {
          const invoiceLocationId = payment.invoice?.estimate?.location_id || payment.invoice?.location_id || payment.invoice?.extra?.location_id
          const targetAccountsType = payment.invoice?.estimate?.target_accounts_type || payment.invoice?.extra?.target_accounts_type
          const matches = invoiceLocationId === userLocationId
          const blockedByHeadOfficeRoute = targetAccountsType === "head-office-accounts"

          if (!matches || blockedByHeadOfficeRoute) {
            console.log("[Payments API] Filtering out payment:", {
              paymentId: payment.id,
              invoiceLocationId,
              targetAccountsType,
              userLocationId,
              reason: !matches ? "location_mismatch" : "head_office_route"
            })
            return false
          }

          return true
        })
        console.log("[Payments API] Regional accounts - Filtered payments by location and route:", {
          original: data.length,
          filtered: filteredPayments.length,
          userLocationId
        })
      } else if (!isHeadOffice && userLocationId) {
        // Fallback for other regional roles
        filteredPayments = filteredPayments.filter((payment: any) => {
          const invoiceLocationId = payment.invoice?.estimate?.location_id || payment.invoice?.location_id || payment.invoice?.extra?.location_id
          return invoiceLocationId === userLocationId
        })
        console.log("[Payments API] Non-head-office - Filtered payments by location:", filteredPayments.length)
      }

      // Calculate total paid for each invoice and fetch user names separately
      const paymentsWithBalance = await Promise.all(filteredPayments.map(async (payment: any) => {
        // Get all payments for this invoice
        const invoicePayments = filteredPayments.filter((p: any) => p.invoice_id === payment.invoice_id)
        const totalPaid = roundCurrency(invoicePayments.reduce((sum, p) => sum + (Number(p.amount_paid) || Number(p.amount) || 0), 0))
        const invoiceTotals = calculateInvoiceTotals(payment.invoice)
        const balance = roundCurrency(Math.max(0, invoiceTotals.totalInclusive - totalPaid))

        // Try to fetch the user who processed the payment (if processed_by exists)
        let processedByName = 'N/A'
        const processedById = payment.processed_by || payment.created_by
        if (processedById) {
          const { data: userProfile } = await supabase
            .from("user_profiles")
            .select("first_name, last_name")
            .eq("id", processedById)
            .single()
          
          if (userProfile) {
            processedByName = `${userProfile.first_name} ${userProfile.last_name}`
          }
        }

        // Transform to expected structure with correct field names
        return {
          ...payment,
          invoice: payment.invoice
            ? {
                ...payment.invoice,
                total_amount: invoiceTotals.totalInclusive,
              }
            : payment.invoice,
          amount: payment.amount_paid || payment.amount, // Support both column names
          total_paid: totalPaid,
          balance_remaining: balance,
          created_by_name: processedByName
        }
      }))

      console.log("[Payments API] Returning payments with balance:", paymentsWithBalance.length)
      return NextResponse.json({ success: true, payments: paymentsWithBalance })
    }

    // First, get invoices filtered by location if needed
    let invoiceQuery = supabase
      .from("invoices")
      .select(`
        id,
        location_id,
        extra,
        estimate:estimates_table!invoices_estimate_id_fkey(
          target_accounts_type,
          location_id
        )
      `)
      .eq("status", "approved")

    if (invoiceId) {
      invoiceQuery = invoiceQuery.eq("id", invoiceId)
    }

    const { data: invoices, error: invoicesError } = await invoiceQuery

    if (invoicesError) {
      console.error("[v0] Error fetching invoices:", invoicesError)
      return NextResponse.json({ success: false, error: invoicesError.message }, { status: 500 })
    }

    if (!invoices || invoices.length === 0) {
      return NextResponse.json({ success: true, payments: [] })
    }

    let accessibleInvoices = invoices

    if (!isHeadOffice && userLocationId) {
      accessibleInvoices = accessibleInvoices.filter((inv: any) => {
        const invoiceLocationId = inv.location_id || inv.extra?.location_id || inv.estimate?.location_id
        return invoiceLocationId === userLocationId
      })
    }

    if (isRegionalAccounts) {
      accessibleInvoices = accessibleInvoices.filter((inv: any) => {
        const targetAccountsType = inv.estimate?.target_accounts_type || inv.extra?.target_accounts_type
        return targetAccountsType !== "head-office-accounts"
      })
    }

    if (accessibleInvoices.length === 0) {
      return NextResponse.json({ success: true, payments: [] })
    }

    const invoiceIds = accessibleInvoices.map((inv) => inv.id)

    // Now get payments for these invoices
    let query = supabase
      .from("payments")
      .select(`
        *,
        invoice:invoices(
          invoice_number, 
          total_amount,
          subtotal,
          line_items,
          discount_percentage,
          discount_amount,
          commission_percentage,
          commission_amount,
          extra,
          client:clients(name, email)
        ),
        created_by_user:user_profiles(full_name, email)
      `)
      .in("invoice_id", invoiceIds)
      .order("created_at", { ascending: false })

    const { data, error } = await query

    if (error) {
      console.error("[v0] Error fetching payments:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, payments: data || [] })
  } catch (error: any) {
    console.error("[v0] Error in payments API:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch payments" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const supabase = getSupabaseAdminClient()

    // Validate required fields
    if (!body.invoice_id || !body.amount || !body.payment_date || !body.payment_method) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Fetch the invoice to validate payment amount
    const { data: invoice, error: invoiceError } = await supabase
      .from("invoices")
      .select("id, total_amount, subtotal, line_items, discount_percentage, discount_amount, commission_percentage, commission_amount, status")
      .eq("id", body.invoice_id)
      .single()

    console.log("[PAYMENT POST] Invoice lookup:", {
      invoice_id: body.invoice_id,
      found: !!invoice,
      error: invoiceError?.message
    })

    if (invoiceError || !invoice) {
      console.error("[PAYMENT POST] Invoice lookup failed:", invoiceError)
      return NextResponse.json(
        { success: false, error: "Invoice not found" },
        { status: 404 }
      )
    }

    // Calculate current paid amount from existing payments
    const { data: existingPayments } = await supabase
      .from("payments")
      .select("amount_paid")
      .eq("invoice_id", body.invoice_id)

    const currentPaidAmount = roundCurrency(existingPayments?.reduce((sum, p) => sum + (Number(p.amount_paid) || 0), 0) || 0)
    const paymentAmount = roundCurrency(Number(body.amount) || 0)
    const invoiceTotal = calculateInvoiceTotals(invoice).totalInclusive || roundCurrency(invoice.total_amount)
    const remainingBalance = roundCurrency(Math.max(0, invoiceTotal - currentPaidAmount))

    console.log("[Payment API] Payment validation:", {
      invoiceTotal,
      currentPaidAmount,
      remainingBalance,
      paymentAmount,
      invoice_id: body.invoice_id
    })

    // Check if invoice is already fully paid
    if (remainingBalance <= 0.01) { // Allow small floating point differences
      return NextResponse.json(
        { 
          success: false, 
          error: `This invoice has already been fully paid. Total: GHS ${invoiceTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}, Already Paid: GHS ${currentPaidAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}. No additional payment is needed.` 
        },
        { status: 400 }
      )
    }

    // Validate payment amount doesn't exceed remaining balance
    if (paymentAmount > remainingBalance + 0.01) { // Allow small floating point differences
      return NextResponse.json(
        { 
          success: false, 
          error: `Payment amount (GHS ${paymentAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}) exceeds remaining balance (GHS ${remainingBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}). Please adjust the payment amount.` 
        },
        { status: 400 }
      )
    }

    const newPaidAmount = roundCurrency(currentPaidAmount + paymentAmount)

    // Generate unique payment number
    const paymentNumber = `PAY-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`

    // Insert payment record - use correct column names from schema
    const paymentData = {
      payment_number: paymentNumber,
      invoice_id: body.invoice_id,
      amount_paid: body.amount, // Schema uses amount_paid, not amount
      payment_date: body.payment_date,
      payment_method: body.payment_method,
      reference_number: body.reference_number || null,
      processed_by: body.processed_by || body.created_by || null, // Schema uses processed_by, not created_by
      status: 'completed' // Explicitly set status to completed
    }

    const { data: payment, error: paymentError } = await supabase
      .from("payments")
      .insert(paymentData)
      .select()
      .single()

    if (paymentError) {
      console.error("[v0] Error creating payment:", paymentError)
      return NextResponse.json({ success: false, error: paymentError.message }, { status: 500 })
    }

    // Update invoice status based on payment
    let newStatus = invoice.status
    if (newPaidAmount >= invoice.total_amount - 0.01) {
      newStatus = "paid"
    } else if (newPaidAmount > 0) {
      newStatus = "partially_paid"
    }

    const { error: updateError } = await supabase
      .from("invoices")
      .update({
        status: newStatus,
        updated_at: new Date().toISOString()
      })
      .eq("id", body.invoice_id)

    if (updateError) {
      console.error("[v0] Error updating invoice:", updateError)
      // Payment was created but invoice update failed - log this
      console.error("CRITICAL: Payment created but invoice not updated. Payment ID:", payment.id)
    }

    // Update pest_request workflow status if invoice has an estimate linked to a pest_request
    try {
      // Get invoice with estimate and pest_request relationship
      const { data: invoiceWithEstimate } = await supabase
        .from("invoices")
        .select(`
          id,
          invoice_number,
          estimate:estimates_table!invoices_estimate_id_fkey(
            id,
            estimate_number,
            pest_request_id
          )
        `)
        .eq("id", body.invoice_id)
        .single()
      
      const estimate = invoiceWithEstimate?.estimate as any
      if (estimate?.pest_request_id) {
        const pestRequestId = estimate.pest_request_id
        
        // Get user profile for name
        const { data: processedByUser } = await supabase
          .from("user_profiles")
          .select("full_name")
          .eq("id", body.processed_by || body.created_by)
          .single()
        
        const userName = processedByUser?.full_name || "Accounts Staff"
        
        // Determine workflow stage based on payment completion
        const workflowStage = newStatus === "paid" ? "payment_completed" : "payment_partial"
        const pestRequestStatus = newStatus === "paid" ? "payment_completed" : "payment_partial"
        
        // Update pest_request status
        await supabase
          .from("pest_requests")
          .update({ 
            status: pestRequestStatus,
            updated_at: new Date().toISOString()
          })
          .eq("id", pestRequestId)
        
        // Record workflow history
        await updateWorkflowStatus(
          pestRequestId,
          workflowStage,
          body.processed_by || body.created_by,
          userName,
          newStatus === "paid" 
            ? `Payment completed. Invoice ${invoiceWithEstimate?.invoice_number} fully paid (GHS ${newPaidAmount.toFixed(2)})`
            : `Partial payment received. Invoice ${invoiceWithEstimate?.invoice_number} - Paid: GHS ${newPaidAmount.toFixed(2)} of GHS ${invoice.total_amount.toFixed(2)}`
        )
        
        console.log("[Payment API] Updated pest_request workflow status to", workflowStage)
      }
    } catch (workflowError) {
      console.warn("[Payment API] Workflow update failed (non-blocking):", workflowError)
    }

    return NextResponse.json({ 
      success: true, 
      data: payment,
      invoice_status: newStatus,
      new_paid_amount: newPaidAmount
    })
  } catch (error: any) {
    console.error("[v0] Error in payment creation:", error)
    return NextResponse.json({ success: false, error: error.message || "Failed to create payment" }, { status: 500 })
  }
}
