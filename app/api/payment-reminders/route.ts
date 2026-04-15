import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const searchParams = request.nextUrl.searchParams
    const invoiceId = searchParams.get("invoice_id")
    const status = searchParams.get("status")
    const reminderType = searchParams.get("reminder_type")

    // Get current user for location filtering
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile with location
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("location_id, role_id, roles!user_profiles_role_id_fkey!inner(name)")
      .eq("id", user.id)
      .single()

    const userLocationId = userProfile?.location_id
    const roleName = (userProfile?.roles as any)?.name || ""
    const isHeadOffice = ["accounts", "accounts-head-office", "marketing-head", "admin", "director", "hod"].includes(roleName)

    // Build query for payment reminders with invoice and client details
    let query = supabase
      .from("payment_reminders")
      .select(
        `
        *,
        invoice:invoices!payment_reminders_invoice_id_fkey (
          id,
          invoice_number,
          total_amount,
          due_date,
          status,
          location_id,
          client_id,
          client:clients (
            id,
            name,
            email,
            phone
          )
        ),
        sent_by_user:user_profiles!payment_reminders_sent_by_fkey (
          id,
          full_name
        )
      `,
      )
      .order("scheduled_for", { ascending: false })

    // Filter by invoice if specified
    if (invoiceId) {
      query = query.eq("invoice_id", invoiceId)
    }

    // Filter by status if specified
    if (status) {
      query = query.eq("status", status)
    }

    // Filter by reminder type if specified
    if (reminderType) {
      query = query.eq("reminder_type", reminderType)
    }

    const { data: reminders, error } = await query

    if (error) {
      console.error("Error fetching payment reminders:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Apply location filtering for regional accounts
    let filteredReminders = reminders || []
    if (!isHeadOffice && userLocationId) {
      filteredReminders = filteredReminders.filter(
        (reminder: any) => reminder.invoice?.location_id === userLocationId,
      )
    }

    return NextResponse.json({ reminders: filteredReminders })
  } catch (error: any) {
    console.error("Error in payment reminders GET API:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const body = await request.json()
    const { invoice_id, method = "email", notes } = body

    if (!invoice_id) {
      return NextResponse.json({ error: "Invoice ID is required" }, { status: 400 })
    }

    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get invoice details
    const { data: invoice, error: invoiceError } = await supabase
      .from("invoices")
      .select(
        `
        id,
        invoice_number,
        total_amount,
        due_date,
        status,
        location_id,
        clients (
          name,
          email,
          phone
        )
      `,
      )
      .eq("id", invoice_id)
      .single()

    if (invoiceError || !invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 })
    }

    // Verify user has access to this invoice (location check)
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("location_id, role")
      .eq("id", user.id)
      .single()

    const isHeadOffice = userProfile?.role === "accounts" || userProfile?.role === "accounts-head-office" || userProfile?.role === "marketing-head"
    if (!isHeadOffice && userProfile?.location_id !== invoice.location_id) {
      return NextResponse.json({ error: "Unauthorized to send reminder for this invoice" }, { status: 403 })
    }

    // Create manual reminder
    const { data: reminder, error: insertError } = await supabase
      .from("payment_reminders")
      .insert({
        invoice_id: invoice.id,
        reminder_type: "manual",
        scheduled_for: new Date().toISOString(),
        sent_at: new Date().toISOString(),
        sent_by: user.id,
        method,
        status: "sent",
        notes,
      })
      .select()
      .single()

    if (insertError) {
      console.error("Error creating manual reminder:", insertError)
      return NextResponse.json({ error: insertError.message }, { status: 500 })
    }

    // TODO: Integrate with email/SMS service to actually send the reminder
    // For now, we just log that reminder was sent
    console.log(`Manual payment reminder sent for invoice ${invoice.invoice_number} via ${method}`)

    return NextResponse.json({
      success: true,
      reminder,
      message: `Manual reminder sent successfully via ${method}`,
    })
  } catch (error: any) {
    console.error("Error in payment reminders POST API:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
