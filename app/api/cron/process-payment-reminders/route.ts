import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Get all unpaid/partially paid invoices
    const { data: invoices, error: invoicesError } = await supabase
      .from("invoices")
      .select(
        `
        id,
        invoice_number,
        total_amount,
        due_date,
        status,
        location_id,
        clients!invoices_client_id_fkey (
          id,
          name,
          email,
          phone
        ),
        payments (
          id,
          amount,
          payment_date
        )
      `,
      )
      .in("status", ["pending", "partially_paid"])
      .order("due_date", { ascending: true })

    if (invoicesError) {
      console.error("Error fetching invoices:", invoicesError)
      return NextResponse.json({ error: invoicesError.message }, { status: 500 })
    }

    const today = new Date()
    today.setHours(0, 0, 0, 0) // Start of day

    const remindersToCreate = []

    for (const invoice of invoices || []) {
      // Calculate outstanding amount
      const totalPaid =
        invoice.payments?.reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0) || 0
      const outstandingAmount = Number(invoice.total_amount || 0) - totalPaid

      // Skip if fully paid
      if (outstandingAmount <= 0) {
        continue
      }

      const dueDate = new Date(invoice.due_date)
      dueDate.setHours(0, 0, 0, 0)

      // Calculate days until/past due date
      const daysDiff = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

      // Check what type of reminder is needed
      let reminderType: string | null = null

      if (daysDiff === 7) {
        reminderType = "before_due" // 7 days before due date
      } else if (daysDiff === 0) {
        reminderType = "on_due" // Due date
      } else if (daysDiff === -7) {
        reminderType = "overdue_7" // 7 days overdue
      } else if (daysDiff === -14) {
        reminderType = "overdue_14" // 14 days overdue
      } else if (daysDiff === -30) {
        reminderType = "overdue_30" // 30 days overdue
      }

      if (!reminderType) {
        continue // Not a reminder day
      }

      // Check if reminder of this type was already sent
      const { data: existingReminder } = await supabase
        .from("payment_reminders")
        .select("id")
        .eq("invoice_id", invoice.id)
        .eq("reminder_type", reminderType)
        .eq("status", "sent")
        .single()

      if (existingReminder) {
        continue // Already sent this type of reminder
      }

      // Schedule new reminder
      remindersToCreate.push({
        invoice_id: invoice.id,
        reminder_type: reminderType,
        scheduled_for: today.toISOString(),
        method: "email", // Default to email, could be enhanced to support SMS
        status: "pending",
        notes: `Automated ${reminderType} reminder for invoice ${invoice.invoice_number}`,
      })
    }

    // Insert all new reminders
    if (remindersToCreate.length > 0) {
      const { data: insertedReminders, error: insertError } = await supabase
        .from("payment_reminders")
        .insert(remindersToCreate)
        .select()

      if (insertError) {
        console.error("Error inserting reminders:", insertError)
        return NextResponse.json({ error: insertError.message }, { status: 500 })
      }

      // TODO: Integrate with email/SMS service to send reminders
      // For now, mark them as sent
      const reminderIds = insertedReminders?.map((r: any) => r.id) || []
      if (reminderIds.length > 0) {
        await supabase
          .from("payment_reminders")
          .update({
            status: "sent",
            sent_at: new Date().toISOString(),
          })
          .in("id", reminderIds)
      }

      console.log(`Processed ${remindersToCreate.length} payment reminders`)

      return NextResponse.json({
        success: true,
        reminders_processed: remindersToCreate.length,
        reminders: insertedReminders,
      })
    }

    return NextResponse.json({
      success: true,
      reminders_processed: 0,
      message: "No reminders to process today",
    })
  } catch (error: any) {
    console.error("Error in process-payment-reminders API:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
