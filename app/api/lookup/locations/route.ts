import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

function buildMissingColumnMessage(table: string, column: string) {
  return `The ${table}.${column} column is missing. Run scripts/ADD_LOOKUP_TABLE_SUPPORT.sql in Supabase to add it.`
}

export async function GET(request: Request) {
  try {
    const supabase = getSupabaseAdminClient()
    const { searchParams } = new URL(request.url)
    const activeOnlyParam = searchParams.get("activeOnly")
    const activeOnly = activeOnlyParam === null ? true : activeOnlyParam !== "false"

    console.log("[Location API] Fetching locations...", { activeOnly })

    const { data, error } = await supabase
      .from("locations")
      .select("*")
      .order("name")

    if (error) {
      console.error("[Location API] Error fetching locations:", error)
      return NextResponse.json({ error: "Failed to fetch locations" }, { status: 500 })
    }

    const normalized = (data || []).map((location: any) => ({
      id: location.id,
      name: location.name,
      region: location.region,
      type: location.type,
      gps_code: location.gps_code,
      is_active: location.is_active !== false,
    }))

    const filtered = activeOnly ? normalized.filter((loc) => loc.is_active) : normalized

    console.log("[Location API] Found locations:", filtered.length)

    return NextResponse.json({
      success: true,
      locations: filtered,
      data: filtered,
    })
  } catch (error) {
    console.error("[Location API] Locations API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const supabase = getSupabaseAdminClient()

    const body = await request.json()
    console.log("[Location API] POST request body:", body)
    const { name, region, type, gps_code, is_active } = body

    if (!name) {
      console.error("[Location API] Name is required")
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    const insertData: Record<string, any> = { name }
    if (region !== undefined && region !== null) insertData.region = region
    if (type !== undefined && type !== null) insertData.type = type
    if (gps_code !== undefined && gps_code !== null) insertData.gps_code = gps_code
    if (is_active !== undefined) insertData.is_active = is_active
    
    console.log("[Location API] Inserting data:", insertData)

    const { data, error } = await supabase
      .from("locations")
      .insert(insertData)
      .select()
      .single()

    if (error) {
      if ((error as any)?.code === "42703") {
        return NextResponse.json({ error: buildMissingColumnMessage("locations", "is_active") }, { status: 500 })
      }
      console.error("[Location API] Supabase error:", error)
      return NextResponse.json({ 
        error: error.message || "Failed to create location",
        details: error.details || error.hint || "No additional details" 
      }, { status: 500 })
    }

    console.log("[Location API] Location created successfully:", data)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error("[Location API] POST exception:", error)
    return NextResponse.json({ 
      error: error.message || "Internal server error",
      details: error.toString()
    }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = getSupabaseAdminClient()

    const body = await request.json()
    const { id, name, region, type, gps_code, is_active } = body

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 })
    }

    // Build update object with only provided fields
    const updateData: Record<string, any> = {}
    if (name !== undefined) updateData.name = name
    if (region !== undefined) updateData.region = region
    if (type !== undefined) updateData.type = type
    if (gps_code !== undefined) updateData.gps_code = gps_code
    if (is_active !== undefined) updateData.is_active = is_active

    const { data, error } = await supabase
      .from("locations")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      if ((error as any)?.code === "42703") {
        return NextResponse.json({ error: buildMissingColumnMessage("locations", "is_active") }, { status: 500 })
      }
      console.error("[v0] Error updating location:", error)
      return NextResponse.json({ error: "Failed to update location" }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("[v0] Location PATCH error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = getSupabaseAdminClient()

    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 })
    }

    const { error } = await supabase.from("locations").delete().eq("id", id)

    if (error) {
      console.error("[v0] Error deleting location:", error)
      return NextResponse.json({ error: "Failed to delete location" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Location DELETE error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
