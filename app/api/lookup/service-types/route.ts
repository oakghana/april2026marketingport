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
      .from("pest_service_types")
      .select("id, service_name, description, is_active")
      .eq("is_active", true)
      .order("service_name")

    if (error) {
      console.error("[v0] Error fetching service types:", error)
      return NextResponse.json({ success: false, error: "Failed to fetch service types" }, { status: 500 })
    }

    console.log("[v0] Fetched pest_service_types:", data)

    return NextResponse.json({ success: true, data: data || [] })
  } catch (error) {
    console.error("[v0] Service types API error:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
