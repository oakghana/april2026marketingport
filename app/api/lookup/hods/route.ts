import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const departmentIdParam = searchParams.get("department_id")

    const supabase = getSupabaseAdminClient()

    // First, get the HOD role ID
    const { data: hodRole, error: roleError } = await supabase
      .from("roles")
      .select("id")
      .eq("name", "hod")
      .single()

    if (roleError || !hodRole) {
      console.error("[HODs API] Error fetching HOD role:", roleError)
      return NextResponse.json(
        { 
          success: false,
          error: "Failed to fetch HOD role", 
          details: roleError?.message 
        },
        { status: 500 }
      )
    }

    // Build query to get HODs using role_id
    let query = supabase
      .from("user_profiles")
      .select(`
        id,
        full_name,
        staff_number,
        email,
        department_id,
        departments(id, name)
      `)
      .eq("role_id", hodRole.id)
      .eq("is_active", true)
      .order("full_name")

    // Filter by department if provided - convert to integer
    if (departmentIdParam) {
      const departmentId = parseInt(departmentIdParam, 10)
      if (!isNaN(departmentId)) {
        query = query.eq("department_id", departmentId)
      } else {
        console.warn("[HODs API] Invalid department_id format:", departmentIdParam)
      }
    }

    const { data, error } = await query

    if (error) {
      console.error("[HODs API] Error fetching HODs:", error)
      return NextResponse.json(
        { 
          success: false,
          error: "Failed to fetch HODs", 
          details: error.message 
        },
        { status: 500 }
      )
    }

    // Format the response
    const formattedData = (data || []).map((hod: any) => ({
      id: hod.id,
      name: hod.full_name,
      staff_number: hod.staff_number,
      email: hod.email,
      department_id: hod.department_id,
      department_name: hod.departments?.name || "Unknown"
    }))

    console.log(`[HODs API] Found ${formattedData.length} HODs${departmentIdParam ? ` for department ${departmentIdParam}` : ''}`)

    return NextResponse.json({
      success: true,
      data: formattedData
    })
  } catch (error) {
    console.error("[HODs API] Unexpected error:", error)
    return NextResponse.json(
      { 
        success: false,
        error: "An unexpected error occurred" 
      },
      { status: 500 }
    )
  }
}
