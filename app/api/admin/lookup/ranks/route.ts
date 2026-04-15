import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/admin-client"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabase = getSupabaseAdminClient()
    const { data, error } = await supabase.from("ranks").select("*").order("level")

    if (error) throw error

    return NextResponse.json({ ranks: data || [] })
  } catch (error) {
    console.error("[v0] Error fetching ranks:", error)
    return NextResponse.json({ error: "Failed to fetch ranks" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const body = await request.json()

    const { data, error } = await supabase
      .from("ranks")
      .insert({
        name: body.name,
        level: body.level || 1,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ rank: data })
  } catch (error) {
    console.error("[v0] Error creating rank:", error)
    return NextResponse.json({ error: "Failed to create rank" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const body = await request.json()
    const { id, ...updates } = body

    const { data, error } = await supabase.from("ranks").update(updates).eq("id", id).select().single()

    if (error) throw error

    return NextResponse.json({ rank: data })
  } catch (error) {
    console.error("[v0] Error updating rank:", error)
    return NextResponse.json({ error: "Failed to update rank" }, { status: 500 })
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

    const { error } = await supabase.from("ranks").delete().eq("id", id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Error deleting rank:", error)
    return NextResponse.json({ error: "Failed to delete rank" }, { status: 500 })
  }
}
