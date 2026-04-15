import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabase = getSupabaseAdminClient()

    const { data, error } = await supabase
      .from("clients")
      .select(`id, name, phone, email, location_id, is_active`)
      .eq("is_active", true)
      .order("name", { ascending: true })

    if (error) {
      console.error("[v0] Error fetching clients:", error)
      return NextResponse.json({ error: "Failed to fetch clients" }, { status: 500 })
    }

    return NextResponse.json(data || [])
  } catch (error) {
    console.error("[v0] Clients API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
