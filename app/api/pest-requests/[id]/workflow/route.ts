import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { WorkflowStage, WorkflowStatusManager, updateWorkflowStatus } from "@/lib/workflow-status"
import { sendWorkflowStageNotification } from "@/lib/workflow-notifications"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await createClient()
    const resolvedParams = await params
    const body = await request.json()
    
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    const { 
      newStage, 
      notes, 
      performedByName 
    }: { 
      newStage: WorkflowStage
      notes?: string
      performedByName?: string
    } = body

    // Get user profile for name if not provided
    let userName = performedByName
    if (!userName) {
      const { data: userProfile } = await supabase
        .from("user_profiles")
        .select("full_name")
        .eq("id", user.id)
        .single()
      
      userName = userProfile?.full_name || "Unknown User"
    }

    // Get current request to validate
    const { data: pestRequest, error: requestError } = await supabase
      .from("pest_requests")
      .select("id, status, created_at")
      .eq("id", resolvedParams.id)
      .single()

    if (requestError || !pestRequest) {
      return NextResponse.json({ error: "Pest request not found" }, { status: 404 })
    }

    // Validate stage transition
    const validTransitions = getValidTransitions(pestRequest.status)
    if (!validTransitions.includes(newStage)) {
      return NextResponse.json({ 
        error: `Invalid stage transition from ${pestRequest.status} to ${newStage}` 
      }, { status: 400 })
    }

    // Update workflow status
    const stageHistory = await updateWorkflowStatus(
      resolvedParams.id,
      newStage,
      user.id,
      userName,
      notes
    )

    // Update the pest request status
    const { error: updateError } = await supabase
      .from("pest_requests")
      .update({
        status: newStage,
        updated_at: new Date().toISOString()
      })
      .eq("id", resolvedParams.id)

    if (updateError) {
      console.error("[Workflow API] Update error:", updateError)
      return NextResponse.json({ error: "Failed to update status" }, { status: 500 })
    }

    // Log workflow change
    await supabase
      .from("workflow_history")
      .insert({
        request_id: resolvedParams.id,
        request_type: "pest_request",
        from_stage: pestRequest.status,
        to_stage: newStage,
        changed_by: user.id,
        changed_by_name: userName,
        notes,
        created_at: new Date().toISOString()
      })

    // Send notifications based on stage
    await sendWorkflowNotifications(resolvedParams.id, newStage, userName)

    return NextResponse.json({
      success: true,
      data: {
        newStage,
        stageHistory,
        message: `Status updated to ${WorkflowStatusManager.getStageConfig(newStage).name}`
      }
    })

  } catch (error: any) {
    console.error("[Workflow API] Error:", error)
    return NextResponse.json({ 
      error: error.message || "Failed to update workflow status" 
    }, { status: 500 })
  }
}

function getValidTransitions(currentStage: string): WorkflowStage[] {
  const transitions: Record<string, WorkflowStage[]> = {
    'submitted': ['pending_hod', 'hod_approved'],
    'pending_hod': ['hod_approved', 'submitted'], // Can reject back to submitted
    'hod_approved': ['assigned', 'pending_hod'], // Can un-approve
    'assigned': ['estimate_draft', 'hod_approved'], // Can unassign
    'estimate_draft': ['estimate_pending', 'assigned'],
    'estimate_pending': ['estimate_approved', 'estimate_draft'], // Can reject back
    'estimate_approved': ['invoice_generated', 'estimate_pending'],
    'invoice_generated': ['invoice_sent', 'estimate_approved'],
    'invoice_sent': ['payment_partial', 'payment_completed', 'invoice_generated'],
    'payment_partial': ['payment_completed', 'invoice_sent'],
    'payment_completed': ['completed'],
    'completed': [] // Final state
  }

  return transitions[currentStage] || []
}

async function sendWorkflowNotifications(requestId: string, newStage: WorkflowStage, changedBy: string) {
  try {
    const supabase = await createClient()
    const stageConfig = WorkflowStatusManager.getStageConfig(newStage)
    
    console.log(`[Workflow Notification] Request ${requestId} moved to ${newStage} by ${changedBy}`)
    console.log(`[Workflow Notification] Next action: ${stageConfig.nextAction} by ${stageConfig.nextActionBy}`)
    
    // Get request details
    const { data: pestRequest } = await supabase
      .from("pest_requests")
      .select(`
        *,
        location:locations(name),
        estimates:estimates_table(estimate_number, total_amount),
        invoices:invoices(invoice_number, total_amount)
      `)
      .eq("id", requestId)
      .single()

    if (!pestRequest || !pestRequest.client_email) {
      console.log(`[Workflow Notification] No client email found for request ${requestId}`)
      return
    }

    // Get location name
    let locationName = "Unknown Location"
    if (pestRequest.location && Array.isArray(pestRequest.location) && pestRequest.location[0]) {
      locationName = pestRequest.location[0].name
    } else if (pestRequest.custom_location_name) {
      locationName = pestRequest.custom_location_name
    }

    // Get assigned team member name if available
    let assignedTo = undefined
    if (pestRequest.assigned_to) {
      const { data: assignedUser } = await supabase
        .from("user_profiles")
        .select("full_name")
        .eq("id", pestRequest.assigned_to)
        .single()
      assignedTo = assignedUser?.full_name
    }

    // Get estimate details if available
    let estimateNumber = undefined
    let amount = undefined
    if (pestRequest.estimates && Array.isArray(pestRequest.estimates) && pestRequest.estimates[0]) {
      estimateNumber = pestRequest.estimates[0].estimate_number
      amount = pestRequest.estimates[0].total_amount
    }

    // Get invoice details if available
    let invoiceNumber = undefined
    if (pestRequest.invoices && Array.isArray(pestRequest.invoices) && pestRequest.invoices[0]) {
      invoiceNumber = pestRequest.invoices[0].invoice_number
      amount = amount || pestRequest.invoices[0].total_amount
    }

    // Prepare email data
    const emailData = {
      requestNumber: pestRequest.request_number || `REQ-${requestId}`,
      clientName: pestRequest.client_name || pestRequest.custom_client_name || "Valued Customer",
      clientEmail: pestRequest.client_email,
      businessName: pestRequest.business_name,
      serviceType: pestRequest.service_type || "Pest Control Service",
      location: locationName,
      requestDate: new Date(pestRequest.created_at).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      }),
      priority: pestRequest.priority,
      currentStage: newStage,
      assignedTo,
      estimateNumber,
      invoiceNumber,
      amount,
      comments: undefined,
    }

    // Send notification based on stage
    await sendWorkflowStageNotification(newStage, emailData)
    
  } catch (error) {
    console.error(`[Workflow Notification] Error sending notification:`, error)
    // Don't throw - notifications are non-blocking
  }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await createClient()
    const resolvedParams = await params

    // Get workflow history for this request
    const { data: history, error } = await supabase
      .from("workflow_history")
      .select(`
        *,
        changed_by_user:user_profiles!workflow_history_changed_by_fkey(full_name, email)
      `)
      .eq("request_id", resolvedParams.id)
      .order("created_at", { ascending: true })

    if (error) {
      console.error("[Workflow History API] Error:", error)
      return NextResponse.json({ error: "Failed to fetch history" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: history || []
    })

  } catch (error: any) {
    console.error("[Workflow History API] Error:", error)
    return NextResponse.json({ 
      error: error.message || "Failed to fetch workflow history" 
    }, { status: 500 })
  }
}
