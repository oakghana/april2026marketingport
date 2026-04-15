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

    // Get users who are marketing staff (marketing-regional, marketing-head, marketing-head-office)
    const { data, error } = await supabaseAdmin
      .from("user_profiles")
      .select(
        `
        id,
        full_name,
        email,
        role:roles(name, display_name),
        location:locations(name)
      `
      )
      .in("roles.name", ["marketing-regional", "marketing-head", "marketing-head-office"])
      .order("full_name")

    if (error) {
      console.error("[HOD Assignments] Error fetching marketing managers:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const formatted = data.map((user: any) => ({
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role?.display_name || user.role?.name || "Unknown",
      location: user.location?.name || null,
    }))

    return NextResponse.json(formatted)
  } catch (error) {
    console.error("[HOD Assignments] Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
