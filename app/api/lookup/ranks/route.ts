import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    const { data, error } = await supabaseAdmin
      .from("ranks")
      .select("id, name, level, is_active")
      .eq("is_active", true)
      .order("level")

    if (error) {
      console.error("[v0] Error fetching ranks:", error)
      return NextResponse.json({ error: "Failed to fetch ranks" }, { status: 500 })
    }

    // Map to expected format - use 'name' not 'rank_name' and wrap in {ranks: []}
    const mapped = data?.map(rank => ({
      id: rank.id,
      name: rank.name,
      level: rank.level
    })) || []

    return NextResponse.json({ ranks: mapped })
  } catch (error) {
    console.error("[v0] Ranks API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
