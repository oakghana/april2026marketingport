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

    const { data: roles, error } = await supabaseAdmin
      .from("roles")
      .select("*")
      .order("name")

    if (error) throw error

    return NextResponse.json({ success: true, roles })
  } catch (error) {
    console.error("[Roles API] GET error:", error)
    return NextResponse.json(
      { success: false, error: "Failed to fetch roles" },
      { status: 500 }
    )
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

    const { id, name, display_name, description, is_active } = body

    if (id) {
      // Update existing role
      const { data, error } = await supabaseAdmin
        .from("roles")
        .update({
          name,
          display_name,
          description,
          is_active: is_active !== undefined ? is_active : true,
        })
        .eq("id", id)
        .select()
        .single()

      if (error) throw error

      return NextResponse.json({ success: true, role: data })
    } else {
      // Create new role
      const { data, error } = await supabaseAdmin
        .from("roles")
        .insert({
          name,
          display_name,
          description,
          is_active: is_active !== undefined ? is_active : true,
        })
        .select()
        .single()

      if (error) throw error

      return NextResponse.json({ success: true, role: data })
    }
  } catch (error) {
    console.error("[Roles API] POST error:", error)
    return NextResponse.json(
      { success: false, error: "Failed to save role" },
      { status: 500 }
    )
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

    const { id, is_active } = body

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Role ID required" },
        { status: 400 }
      )
    }

    const { data, error } = await supabaseAdmin
      .from("roles")
      .update({ is_active })
      .eq("id", id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, role: data })
  } catch (error) {
    console.error("[Roles API] PATCH error:", error)
    return NextResponse.json(
      { success: false, error: "Failed to update role status" },
      { status: 500 }
    )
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
      return NextResponse.json(
        { success: false, error: "Role ID required" },
        { status: 400 }
      )
    }

    const { error } = await supabaseAdmin.from("roles").delete().eq("id", id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[Roles API] DELETE error:", error)
    return NextResponse.json(
      { success: false, error: "Failed to delete role" },
      { status: 500 }
    )
  }
}
