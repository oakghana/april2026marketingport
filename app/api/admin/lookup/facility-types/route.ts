import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function GET() {
  try {
    const { data, error } = await supabase
      .from("facility_types")
      .select("*")
      .eq("is_active", true)
      .order("facility_name")

    if (error) throw error

    return NextResponse.json({ facilities: data || [] })
  } catch (error) {
    console.error("[v0] Error fetching facility types:", error)
    return NextResponse.json({ error: "Failed to fetch facility types" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const { data, error } = await supabase
      .from("facility_types")
      .insert({
        facility_name: body.facility_name,
        description: body.description || null,
        is_active: body.is_active !== false,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ facility: data })
  } catch (error) {
    console.error("[v0] Error creating facility type:", error)
    return NextResponse.json({ error: "Failed to create facility type" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updates } = body

    const { data, error } = await supabase.from("facility_types").update(updates).eq("id", id).select().single()

    if (error) throw error

    return NextResponse.json({ facility: data })
  } catch (error) {
    console.error("[v0] Error updating facility type:", error)
    return NextResponse.json({ error: "Failed to update facility type" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 })
    }

    const { error } = await supabase.from("facility_types").delete().eq("id", id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Error deleting facility type:", error)
    return NextResponse.json({ error: "Failed to delete facility type" }, { status: 500 })
  }
}
