import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/admin-client"

export const dynamic = "force-dynamic"

const sanitizeRoleName = (value: string): string => {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$|\s+/g, "")
}

export async function GET() {
  try {
    const supabase = getSupabaseAdminClient()
    const { data, error } = await supabase
      .from("roles")
      .select("id, name, display_name, description")
      .order("name")

    if (error) throw error

    return NextResponse.json({ roles: data || [] })
  } catch (error) {
    console.error("[v0] Error fetching roles:", error)
    return NextResponse.json({ error: "Failed to fetch roles" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const body = await request.json()
    const rawName = (body.name || body.display_name || "").toString()
    const name = sanitizeRoleName(rawName)
    const displayName = (body.display_name || body.displayName || "").toString().trim()

    if (!name || !displayName) {
      return NextResponse.json({ error: "Name and display name are required" }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("roles")
      .insert({
        name,
        display_name: displayName,
        description: body.description || null,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ role: data })
  } catch (error: any) {
    console.error("[v0] Error creating role:", error)
    const message = error?.message?.includes("duplicate key")
      ? "A role with that name already exists"
      : "Failed to create role"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const body = await request.json()
    const { id } = body

    if (!id) {
      return NextResponse.json({ error: "Role ID is required" }, { status: 400 })
    }

    const updates: Record<string, any> = { updated_at: new Date().toISOString() }

    if (body.name) {
      const sanitized = sanitizeRoleName(body.name)
      if (!sanitized) {
        return NextResponse.json({ error: "Role name cannot be empty" }, { status: 400 })
      }
      updates.name = sanitized
    }

    if (body.display_name || body.displayName) {
      const displayName = (body.display_name || body.displayName).toString().trim()
      if (!displayName) {
        return NextResponse.json({ error: "Display name cannot be empty" }, { status: 400 })
      }
      updates.display_name = displayName
    }

    if (body.description !== undefined) {
      updates.description = body.description || null
    }

    const { data, error } = await supabase.from("roles").update(updates).eq("id", id).select().single()

    if (error) throw error

    return NextResponse.json({ role: data })
  } catch (error: any) {
    console.error("[v0] Error updating role:", error)
    const message = error?.message?.includes("duplicate key")
      ? "A role with that name already exists"
      : "Failed to update role"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Role ID is required" }, { status: 400 })
    }

    const { error } = await supabase.from("roles").delete().eq("id", id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Error deleting role:", error)
    return NextResponse.json({ error: "Failed to delete role" }, { status: 500 })
  }
}
