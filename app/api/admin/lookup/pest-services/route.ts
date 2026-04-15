import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabase = getSupabaseAdminClient()
    const { data, error } = await supabase
      .from("pest_service_types")
      .select("*")
      .eq("is_active", true)
      .order("service_name")

    if (error) throw error

    return NextResponse.json({ services: data || [] })
  } catch (error) {
    console.error("[v0] Error fetching pest services:", error)
    return NextResponse.json({ error: "Failed to fetch pest services" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const body = await request.json()

    const { data, error } = await supabase
      .from("pest_service_types")
      .insert({
        service_name: body.service_name,
        description: body.description || null,
        is_active: body.is_active !== false,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ service: data })
  } catch (error) {
    console.error("[v0] Error creating pest service:", error)
    return NextResponse.json({ error: "Failed to create pest service" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const body = await request.json()
    const { id, ...updates } = body

    const { data, error } = await supabase.from("pest_service_types").update(updates).eq("id", id).select().single()

    if (error) throw error

    return NextResponse.json({ service: data })
  } catch (error) {
    console.error("[v0] Error updating pest service:", error)
    return NextResponse.json({ error: "Failed to update pest service" }, { status: 500 })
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

    const { error } = await supabase.from("pest_service_types").delete().eq("id", id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Error deleting pest service:", error)
    return NextResponse.json({ error: "Failed to delete pest service" }, { status: 500 })
  }
}
