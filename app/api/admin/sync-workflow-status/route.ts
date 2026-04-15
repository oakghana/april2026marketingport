import { NextResponse } from "next/server"
import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase/server"
import { updateWorkflowStatus } from "@/lib/workflow-status"

/**
 * Admin endpoint to sync pest_request workflow status with actual invoice/payment state
 * This fixes requests that are stuck showing old status even though they've progressed
 */
export async function POST(request: Request) {
  try {
    // Verify admin access
    const sessionSupabase = await getSupabaseServerClient()
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const supabase = getSupabaseAdminClient()

    // Check if user is admin or accounts staff
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("role_id, roles(name)")
      .eq("id", authUser.id)
      .single()

    const roleName = (userProfile?.roles as any)?.name
    if (!["admin", "accounts", "director"].includes(roleName)) {
      return NextResponse.json(
        { success: false, error: "Only admins and accounts staff can sync workflow status" },
        { status: 403 }
      )
    }

    let updatedCount = 0
    const updates: any[] = []

    // Step 1: Get all pest_requests with their invoice/payment state
    const { data: requests, error: fetchError } = await supabase
      .from("pest_requests")
      .select(`
        id,
        status,
        requested_by,
        estimates:estimates_table(
          id,
          estimate_number,
          approval_status,
          invoices:invoices(
            id,
            invoice_number,
            status,
            total_amount,
            payments:payments(
              id,
              amount_paid
            )
          )
        )
      `)

    if (fetchError) {
      console.error("[Workflow Sync] Error fetching requests:", fetchError)
      return NextResponse.json({ success: false, error: fetchError.message }, { status: 500 })
    }

    // Step 2: Analyze each request and determine correct status
    for (const request of requests || []) {
      let newStatus = request.status
      let shouldUpdate = false

      const estimates = (request.estimates as any) || []
      
      for (const estimate of estimates) {
        const invoices = estimate.invoices || []
        
        for (const invoice of invoices) {
          const payments = invoice.payments || []
          const totalPaid = payments.reduce((sum: number, p: any) => sum + (p.amount_paid || 0), 0)
          
          // Determine correct status based on invoice and payments
          if (invoice.status === "paid" || totalPaid >= invoice.total_amount - 0.01) {
            newStatus = "payment_completed"
            shouldUpdate = true
          } else if (invoice.status === "partially_paid" || totalPaid > 0) {
            if (newStatus !== "payment_completed") {
              newStatus = "payment_partial"
              shouldUpdate = true
            }
          } else if (invoice.status === "sent") {
            if (!["payment_completed", "payment_partial"].includes(newStatus)) {
              newStatus = "invoice_sent"
              shouldUpdate = true
            }
          } else if (invoice.status === "pending") {
            if (!["payment_completed", "payment_partial", "invoice_sent"].includes(newStatus)) {
              newStatus = "invoice_generated"
              shouldUpdate = true
            }
          }
        }
        
        // If no invoices but estimate is approved
        if (invoices.length === 0 && estimate.approval_status === "approved") {
          if (!["payment_completed", "payment_partial", "invoice_sent", "invoice_generated"].includes(newStatus)) {
            newStatus = "estimate_approved"
            shouldUpdate = true
          }
        }
      }

      // Update if status changed
      if (shouldUpdate && newStatus !== request.status) {
        const { error: updateError } = await supabase
          .from("pest_requests")
          .update({
            status: newStatus,
            updated_at: new Date().toISOString()
          })
          .eq("id", request.id)

        if (!updateError) {
          updatedCount++
          updates.push({
            request_id: request.id,
            old_status: request.status,
            new_status: newStatus
          })

          // Record workflow history
          try {
            await updateWorkflowStatus(
              request.id,
              newStatus as any,
              authUser.id,
              "System Sync",
              `Workflow status synchronized from ${request.status} to ${newStatus}`
            )
          } catch (workflowError) {
            console.warn("[Workflow Sync] Failed to record workflow history:", workflowError)
          }
        } else {
          console.error("[Workflow Sync] Failed to update request:", request.id, updateError)
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Successfully synchronized ${updatedCount} pest request(s)`,
      updated_count: updatedCount,
      updates
    })
  } catch (error: any) {
    console.error("[Workflow Sync] Error:", error)
    return NextResponse.json(
      { success: false, error: error.message || "Failed to sync workflow status" },
      { status: 500 }
    )
  }
}
