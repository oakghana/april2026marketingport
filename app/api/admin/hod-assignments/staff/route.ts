import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function GET() {
  try {
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    )

    // Get all staff members (non-clients) with their HOD info
    const { data, error } = await supabaseAdmin
      .from("user_profiles")
      .select(
        `
        id,
        full_name,
        email,
        role:roles(name, display_name),
        department:departments(name),
        location:locations(name),
        hod:user_profiles!hod_id(id, full_name, email)
      `
      )
      .neq("roles.name", "client")
      .order("full_name")

    if (error) {
      console.error("[HOD Assignments] Error fetching staff:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Format the response
    const formatted = data.map((user: any) => ({
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role?.display_name || user.role?.name || "Unknown",
      department: user.department?.name || null,
      location: user.location?.name || null,
      hod_name: user.hod?.full_name || null,
    }))

    return NextResponse.json(formatted)
  } catch (error) {
    console.error("[HOD Assignments] Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
