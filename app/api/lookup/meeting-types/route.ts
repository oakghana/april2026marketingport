import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabase = getSupabaseAdminClient()

    const { data, error } = await supabase
      .from("meeting_types")
      .select("id, name, description, is_active")
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("[v0] Error fetching meeting types:", error)
      return NextResponse.json({ error: "Failed to fetch meeting types" }, { status: 500 })
    }

    return NextResponse.json(data || [])
  } catch (error) {
    console.error("[v0] Meeting types API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
