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

    // Get user profile to check role and department
    const { data: profile } = await supabase
      .from("user_profiles")
      .select("role, department")
      .eq("user_id", user.id)
      .single()

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 })
    }

    const isHeadOfficeMarketing = profile.role === "marketing" && profile.department === "head_office"
    const isHOD = profile.role === "hod"

    if (!isHeadOfficeMarketing && !isHOD) {
      return NextResponse.json({ error: "Access restricted to head office marketing team" }, { status: 403 })
    }

    let workItems:
      | {
          assignedWork: any[]
          visibleWork: any[]
        }
      | {
          teamMembers: any[]
          assignments: any[]
        }
      | null = null

    if (isHeadOfficeMarketing) {
      // Marketing team - get all items but can only work on assigned ones
      const { data: assignments, error } = await supabase
        .from("work_assignments")
        .select(`
          *,
          marketing_user:user_profiles!work_assignments_assigned_to_fkey(
            user_id,
            full_name,
            email
          ),
          hod_user:user_profiles!work_assignments_assigned_by_fkey(
            full_name
          ),
          estimates!inner(
            id,
            jcr_number,
            client_name,
            amount,
            status,
            location,
            created_at,
            estimated_by,
            hod_approved,
            director_approved,
            top_management_protocol_applied
          )
        `)
        .eq("assigned_to", user.id)
        .eq("status", "active")
        .order("assigned_at", { ascending: false })

      if (error) {
        console.error("Assignment query error:", error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      // Also get all approved work items (visible but not editable unless assigned)
      const { data: allItems, error: allItemsError } = await supabase
        .from("estimates_table")
        .select(`
          id,
          jcr_number,
          client_name,
          amount,
          status,
          location,
          created_at,
          hod_approved,
          director_approved,
          top_management_protocol_applied,
          estimated_by
        `)
        .in("status", ["hod_approved", "director_approved", "completed"])
        .order("created_at", { ascending: false })

      if (allItemsError) {
        console.error("All items query error:", allItemsError)
        return NextResponse.json({ error: allItemsError.message }, { status: 500 })
      }

      // Combine assigned work and all visible items
      const assignedIds = new Set((assignments || []).map((a) => a.estimates?.id))

      workItems = {
        assignedWork: assignments || [],
        visibleWork: (allItems || []).map((item) => ({
          ...item,
          canWork: assignedIds.has(item.id),
          isTopManagement: !!item.top_management_protocol_applied,
        })),
      }
    } else if (isHOD) {
      // HOD - get team members and all work items for assignment
      const { data: teamMembers, error: teamError } = await supabase
        .from("user_profiles")
        .select("user_id, full_name, email")
        .eq("role", "marketing")
        .eq("department", "head_office")

      if (teamError) {
        console.error("Team query error:", teamError)
        return NextResponse.json({ error: teamError.message }, { status: 500 })
      }

      const { data: workAssignments, error: assignmentError } = await supabase
        .from("work_assignments")
        .select(`
          *,
          marketing_user:user_profiles!work_assignments_assigned_to_fkey(
            full_name,
            email
          ),
          estimates!inner(
            id,
            jcr_number,
            client_name,
            amount,
            status,
            location,
            created_at
          )
        `)
        .eq("assigned_by", user.id)
        .order("assigned_at", { ascending: false })

      if (assignmentError) {
        console.error("Assignment query error:", assignmentError)
        return NextResponse.json({ error: assignmentError.message }, { status: 500 })
      }

      workItems = {
        teamMembers: teamMembers || [],
        assignments: workAssignments || [],
      }
    }

    return NextResponse.json({ success: true, data: workItems })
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

export async function POST(request: NextRequest) {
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

    // Only HODs can assign work
    if (!profile || profile.role !== "hod") {
      return NextResponse.json({ error: "Only HODs can assign work" }, { status: 403 })
    }

    const body = await request.json()
    const { estimate_id, assigned_to, assignment_notes, priority } = body

    // Validate required fields
    if (!estimate_id || !assigned_to) {
      return NextResponse.json(
        {
          error: "Missing required fields: estimate_id, assigned_to",
        },
        { status: 400 },
      )
    }

    // Assign work using the database function
    const { data, error } = await supabase.rpc("assign_work_to_marketing", {
      p_estimate_id: estimate_id,
      p_assigned_to: assigned_to,
      p_assigned_by: user.id,
      p_assignment_notes: assignment_notes?.trim() || null,
      p_priority: priority || "medium",
    })

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data,
      message: "Work assigned successfully",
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
