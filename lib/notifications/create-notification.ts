import { getSupabaseAdminClient } from "@/lib/supabase/server"

export interface NotificationData {
  userId: string
  type: "success" | "info" | "warning" | "assignment" | "approval" | "status_change"
  title: string
  message: string
  emoji?: string
  actionLabel?: string
  actionUrl?: string
  relatedId?: string
  relatedType?: string
}

export async function createNotification(data: NotificationData) {
  try {
    const supabase = getSupabaseAdminClient()

    const { data: notification, error } = await supabase
      .from("notifications")
      .insert({
        user_id: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        emoji: data.emoji,
        action_label: data.actionLabel,
        action_url: data.actionUrl,
        related_id: data.relatedId,
        related_type: data.relatedType,
        is_read: false,
        created_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("[createNotification] Error:", error)
      return { success: false, error: error.message }
    }

    console.log("[createNotification] Created:", notification.id, "for user:", data.userId)
    return { success: true, notification }
  } catch (error: any) {
    console.error("[createNotification] Exception:", error)
    return { success: false, error: error.message }
  }
}

export async function notifyStatusChange(params: {
  userId: string
  requestId: string
  requestType: "pest_request" | "meeting_request" | "card_request"
  oldStatus: string
  newStatus: string
  requestTitle?: string
}) {
  const { userId, requestId, requestType, oldStatus, newStatus, requestTitle } = params

  // Determine emoji and message based on status
  let emoji = "📢"
  let title = "Status Update"
  let message = `Your request status changed from "${oldStatus}" to "${newStatus}".`

  if (newStatus === "sent_to_accounts" || newStatus === "invoice_generated") {
    emoji = "💰"
    title = "Invoice Ready!"
    message = `Great news! Your ${requestTitle || "request"} has been processed and an invoice has been generated. You can now proceed with payment.`
  } else if (newStatus === "approved") {
    emoji = "✅"
    title = "Request Approved!"
    message = `Your ${requestTitle || "request"} has been approved and is being processed.`
  } else if (newStatus === "completed") {
    emoji = "🎉"
    title = "Request Completed!"
    message = `Your ${requestTitle || "request"} has been completed successfully!`
  } else if (newStatus === "rejected") {
    emoji = "⚠️"
    title = "Request Status"
    message = `Your ${requestTitle || "request"} status has been updated to "${newStatus}".`
  }

  return await createNotification({
    userId,
    type: "status_change",
    title,
    message,
    emoji,
    actionLabel: "View Request",
    actionUrl: `/dashboard/${requestType === "pest_request" ? "pest-requests" : requestType === "meeting_request" ? "meeting-requests" : "card-requests"}/${requestId}`,
    relatedId: requestId,
    relatedType: requestType,
  })
}

export async function notifyAssignment(params: {
  userId: string
  assignedBy: string
  requestId: string
  requestType: string
  requestTitle?: string
}) {
  const { userId, assignedBy, requestId, requestType, requestTitle } = params

  return await createNotification({
    userId,
    type: "assignment",
    title: "New Assignment! 📋",
    message: `You have been assigned to handle ${requestTitle || "a new request"}. Please review and take appropriate action.`,
    emoji: "📋",
    actionLabel: "View Assignment",
    actionUrl: `/dashboard/${requestType}/${requestId}`,
    relatedId: requestId,
    relatedType: requestType,
  })
}

export async function notifyApproval(params: {
  userId: string
  approvedBy: string
  estimateId: string
  requestTitle?: string
}) {
  const { userId, approvedBy, estimateId, requestTitle } = params

  return await createNotification({
    userId,
    type: "approval",
    title: "Estimate Approved! ✅",
    message: `Your draft estimate for ${requestTitle || "the request"} has been approved! You can now proceed with the next steps.`,
    emoji: "✅",
    actionLabel: "View Estimate",
    actionUrl: `/dashboard/pest-requests?estimateId=${estimateId}`,
    relatedId: estimateId,
    relatedType: "estimate",
  })
}

export async function notifyInvoiceGenerated(params: {
  userId: string
  invoiceId: string
  invoiceNumber: string
  amount: number
  requestTitle?: string
}) {
  const { userId, invoiceId, invoiceNumber, amount, requestTitle } = params

  const formattedAmount = amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

  return await createNotification({
    userId,
    type: "success",
    title: "Invoice Generated! 💰",
    message: `Invoice ${invoiceNumber} for GH₵ ${formattedAmount} has been generated for ${requestTitle || "your request"}. You can now make payment via Mobile Money or other methods.`,
    emoji: "💰",
    actionLabel: "Pay Now",
    actionUrl: `/dashboard/pest-requests?invoice=${invoiceId}`,
    relatedId: invoiceId,
    relatedType: "invoice",
  })
}
