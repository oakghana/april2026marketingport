import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export const dynamic = "force-dynamic"

function buildMissingColumnMessage(column: string) {
  return `The departments.${column} column is missing. Run scripts/ADD_LOOKUP_TABLE_SUPPORT.sql in Supabase to add it.`
}

export async function GET(request: Request) {
  try {
    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    const { searchParams } = new URL(request.url)
    const activeOnly = searchParams.get("activeOnly") === "true"

    const { data, error } = await supabaseAdmin
      .from("departments")
      .select("*")
      .order("name")

    if (error) {
      console.error("[v0] Error fetching departments:", error)
      return NextResponse.json({ error: "Failed to fetch departments" }, { status: 500 })
    }

    const normalized = (data || []).map((dept: any) => ({
      id: dept.id,
      name: dept.name,
      department_name: dept.name,
      description: dept.description,
      is_active: dept.is_active !== false,
      hod_id: dept.hod_id ?? null,
    }))

    const filtered = activeOnly ? normalized.filter((dept) => dept.is_active) : normalized

    return NextResponse.json({ departments: filtered })
  } catch (error) {
    console.error("[v0] Departments API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    const body = await request.json()
    const { name, description, is_active, hod_id } = body

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    const insertData: Record<string, any> = {
      name,
      description,
    }
    if (hod_id !== undefined) insertData.hod_id = hod_id
    if (is_active !== undefined) insertData.is_active = is_active

    const { data, error } = await supabaseAdmin
      .from("departments")
      .insert(insertData)
      .select()
      .single()

    if (error) {
      if ((error as any)?.code === "42703") {
        return NextResponse.json({ error: buildMissingColumnMessage("is_active") }, { status: 500 })
      }
      console.error("[v0] Error creating department:", error)
      return NextResponse.json({ error: "Failed to create department" }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("[v0] Department POST error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    const body = await request.json()
    const { id, name, description, is_active, hod_id } = body

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 })
    }

    // Build update object with only provided fields
    const updateData: Record<string, any> = {}
    if (name !== undefined) updateData.name = name
    if (description !== undefined) updateData.description = description
    if (is_active !== undefined) updateData.is_active = is_active
    if (hod_id !== undefined) updateData.hod_id = hod_id

    const { data, error } = await supabaseAdmin
      .from("departments")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      if ((error as any)?.code === "42703") {
        return NextResponse.json({ error: buildMissingColumnMessage("is_active") }, { status: 500 })
      }
      console.error("[v0] Error updating department:", error)
      return NextResponse.json({ error: "Failed to update department" }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("[v0] Department PATCH error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 })
    }

    const { error } = await supabaseAdmin.from("departments").delete().eq("id", id)

    if (error) {
      console.error("[v0] Error deleting department:", error)
      return NextResponse.json({ error: "Failed to delete department" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Department DELETE error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
