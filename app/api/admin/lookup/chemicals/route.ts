import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/admin-client"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabase = getSupabaseAdminClient()
    const { data, error } = await supabase
      .from("chemicals")
      .select("*")
      .order("name")

    if (error) throw error

    return NextResponse.json({ chemicals: data || [] })
  } catch (error) {
    console.error("[v0] Error fetching chemicals:", error)
    return NextResponse.json({ error: "Failed to fetch chemicals" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const body = await request.json()

    const { data, error } = await supabase
      .from("chemicals")
      .insert({
        name: body.name,
        category: body.category || null,
        unit_of_measure: body.unit_of_measure || body.unit || null,
        rate_per_unit: body.rate_per_unit || body.rate || 0,
        is_active: body.is_active !== undefined ? body.is_active : true,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ chemical: data })
  } catch (error) {
    console.error("[v0] Error creating chemical:", error)
    return NextResponse.json({ error: "Failed to create chemical" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const body = await request.json()
    const { id, ...updates } = body

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 })
    }

    // Build update object with only valid chemical fields
    const updateData: any = {}
    if (updates.name !== undefined) updateData.name = updates.name
    if (updates.category !== undefined) updateData.category = updates.category
    if (updates.unit_of_measure !== undefined) updateData.unit_of_measure = updates.unit_of_measure
    if (updates.rate_per_unit !== undefined) updateData.rate_per_unit = updates.rate_per_unit
    if (updates.is_active !== undefined) updateData.is_active = updates.is_active

    const { data, error } = await supabase.from("chemicals").update(updateData).eq("id", id).select().single()

    if (error) {
      console.error("[v0] Supabase error updating chemical:", error)
      throw error
    }

    return NextResponse.json({ chemical: data })
  } catch (error: any) {
    console.error("[v0] Error updating chemical:", error)
    return NextResponse.json({ error: error.message || "Failed to update chemical" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 })
    }

    const { error } = await supabase.from("chemicals").delete().eq("id", id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Error deleting chemical:", error)
    return NextResponse.json({ error: "Failed to delete chemical" }, { status: 500 })
  }
}
