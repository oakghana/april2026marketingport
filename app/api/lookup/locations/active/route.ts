import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

// Separate endpoint for fetching only active locations (for client dropdowns)
export async function GET() {
  try {
    const supabase = getSupabaseAdminClient()

    console.log("[Location API] Fetching active locations only...")
    
    const { data, error } = await supabase
      .from("locations")
      .select("id, name, region, type, gps_code, is_active")
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("[Location API] Error fetching active locations:", error)
      return NextResponse.json({ error: "Failed to fetch locations" }, { status: 500 })
    }

    console.log("[Location API] Found active locations:", data?.length || 0)
    
    return NextResponse.json({ 
      success: true,
      locations: data || [], 
      data: data || [] 
    })
  } catch (error) {
    console.error("[Location API] Active locations error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
