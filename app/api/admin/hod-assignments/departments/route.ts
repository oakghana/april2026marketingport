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

    // Get all departments with their assigned HOD
    const { data, error } = await supabaseAdmin
      .from("departments")
      .select(
        `
        id,
        name,
        hod:user_profiles(id, full_name, email)
      `
      )
      .order("name")

    if (error) {
      console.error("[HOD Assignments] Error fetching departments:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const formatted = data.map((dept: any) => ({
      id: dept.id,
      name: dept.name,
      hod_name: dept.hod?.full_name || null,
    }))

    return NextResponse.json(formatted)
  } catch (error) {
    console.error("[HOD Assignments] Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
