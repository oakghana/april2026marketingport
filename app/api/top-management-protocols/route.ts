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

    // Fetch protocols
    const { data: protocols, error } = await supabase
      .from("top_management_protocols")
      .select(`
        *,
        approved_profile:user_profiles!top_management_protocols_approved_by_fkey(
          full_name
        ),
        director_profile:user_profiles!top_management_protocols_director_approved_by_fkey(
          full_name
        )
      `)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: protocols || [] })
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
    const { data: profile } = await supabase.from("user_profiles").select("role").eq("user_id", user.id).single()

    // Allow HOD, director, admin
    if (!profile || !["hod", "director", "admin"].includes(profile.role)) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 })
    }

    const body = await request.json()
    const {
      client_name,
      client_email,
      business_name,
      protocol_type,
      waiver_percentage,
      discount_percentage,
      audit_notes,
      expires_at,
    } = body

    // Validate required fields
    if (!client_name || !client_email || !protocol_type) {
      return NextResponse.json(
        {
          error: "Missing required fields: client_name, client_email, protocol_type",
        },
        { status: 400 },
      )
    }

    // Prepare protocol data
    const protocolData = {
      client_name: client_name.trim(),
      client_email: client_email.trim().toLowerCase(),
      business_name: business_name?.trim() || null,
      protocol_type,
      waiver_percentage: waiver_percentage ? Number.parseFloat(waiver_percentage) : null,
      discount_percentage: discount_percentage ? Number.parseFloat(discount_percentage) : null,
      audit_notes: audit_notes?.trim() || null,
      expires_at: expires_at || null,
      approved_by: user.id,
      is_active: false, // Requires director approval first
    }

    // Create protocol using the database function
    const { data, error } = await supabase.rpc("create_top_management_protocol", protocolData)

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data,
      message: "Protocol created successfully and sent for director approval",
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
