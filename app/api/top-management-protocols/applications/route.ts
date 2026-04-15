import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient()

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile to check role
    const { data: profile } = await supabase.from("user_profiles").select("role").eq("user_id", user.id).single()

    // Allow HOD, director, admin
    if (!profile || !["hod", "director", "admin"].includes(profile.role)) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 })
    }

    // Get estimates that have applied top management protocols
    const { data: applications, error } = await supabase
      .from("estimates_table")
      .select(`
        id,
        jcr_number,
        amount,
        status,
        client_name,
        top_management_protocol_applied
      `)
      .not("top_management_protocol_applied", "is", null)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Format the data for the frontend
    const formattedApplications = (applications || []).map((app) => ({
      estimate_id: app.id,
      jcr_number: app.jcr_number,
      client_name: app.client_name,
      amount: app.amount,
      status: app.status,
      protocol_applied: app.top_management_protocol_applied,
    }))

    return NextResponse.json({ success: true, data: formattedApplications })
  } catch (error: any) {
    console.error("Server error:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error.message,
      },
      { status: 500 },
    )
  }
}
