import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()
    const { data, error } = await supabase
      .from("payments")
      .select(`
        *,
        invoice:invoices(
          invoice_number,
          total_amount,
          client:clients(name, email, phone, address),
          estimate:estimates_table(estimate_number)
        ),
        created_by_user:user_profiles(full_name, email)
      `)
      .eq("id", id)
      .single()

    if (error) {
      console.error("[v0] Error fetching payment:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error("[v0] Error in payment fetch:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const supabase = getSupabaseAdminClient()

    const { data, error } = await supabase.from("payments").update(body).eq("id", id).select().single()

    if (error) {
      console.error("[v0] Error updating payment:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error("[v0] Error in payment update:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()

    const { error } = await supabase.from("payments").delete().eq("id", id)

    if (error) {
      console.error("[v0] Error deleting payment:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[v0] Error in payment deletion:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
