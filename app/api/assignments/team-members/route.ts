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
    const { data: profile } = await supabase
      .from("user_profiles")
      .select("role, department")
      .eq("user_id", user.id)
      .single()

    // Only HODs can view team members
    if (!profile || profile.role !== "hod") {
      return NextResponse.json({ error: "Only HODs can view team members" }, { status: 403 })
    }

    // Get team members (marketing role in head office)
    const { data: teamMembers, error } = await supabase
      .from("user_profiles")
      .select(`
        user_id,
        full_name,
        email,
        created_at,
        last_login
      `)
      .eq("role", "marketing")
      .eq("department", "head_office")
      .order("full_name")

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Get workload for each team member
    const teamMembersWithWorkload = await Promise.all(
      (teamMembers || []).map(async (member) => {
        const { data: workload, error: workloadError } = await supabase
          .from("work_assignments")
          .select("id, priority, status")
          .eq("assigned_to", member.user_id)
          .eq("status", "active")

        if (workloadError) {
          console.error("Workload query error:", workloadError)
          return { ...member, workload: [] }
        }

        return {
          ...member,
          workload: workload || [],
          activeAssignments: (workload || []).length,
          highPriorityCount: (workload || []).filter((w) => w.priority === "high").length,
        }
      }),
    )

    return NextResponse.json({ success: true, data: teamMembersWithWorkload })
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
