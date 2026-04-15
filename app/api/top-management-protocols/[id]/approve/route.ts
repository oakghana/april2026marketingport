import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

    const { id } = await params

    // Get user profile to check role
    const { data: profile } = await supabase.from("user_profiles").select("role").eq("user_id", user.id).single()

    // Only directors can approve protocols
    if (!profile || !["director", "admin"].includes(profile.role)) {
      return NextResponse.json({ error: "Only directors can approve protocols" }, { status: 403 })
    }

    const body = await request.json()
    const { approval_notes } = body

    // Approve protocol using the database function
    const { data, error } = await supabase.rpc("approve_top_management_protocol", {
      protocol_id: id,
      director_id: user.id,
      approval_notes: approval_notes?.trim() || null,
    })

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data,
      message: "Protocol approved successfully",
    })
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
