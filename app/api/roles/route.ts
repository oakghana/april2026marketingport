import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data: roles, error } = await supabaseAdmin
      .from("roles")
      .select("*")
      .order("id")

    if (error) {
      console.error("[v0] Error fetching roles:", error)
      return NextResponse.json({ error: "Failed to fetch roles", details: error.message }, { status: 500 })
    }

    return NextResponse.json({ roles: roles || [] })
  } catch (error: any) {
    console.error("[v0] Unexpected error in roles API:", error)
    return NextResponse.json({ error: "Internal server error", details: error.message }, { status: 500 })
  }
}
