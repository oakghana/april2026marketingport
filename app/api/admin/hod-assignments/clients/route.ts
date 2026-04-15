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

    // Get all clients with their assigned marketing manager
    const { data, error} = await supabaseAdmin
      .from("user_profiles")
      .select(
        `
        id,
        full_name,
        email,
        location:locations(name),
        marketing_manager:user_profiles!assigned_marketing_manager_id(id, full_name, email)
      `
      )
      .eq("roles.name", "client")
      .order("full_name")

    if (error) {
      console.error("[HOD Assignments] Error fetching clients:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const formatted = data.map((user: any) => ({
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      location: user.location?.name || null,
      marketing_manager_name: user.marketing_manager?.full_name || null,
    }))

    return NextResponse.json(formatted)
  } catch (error) {
    console.error("[HOD Assignments] Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
