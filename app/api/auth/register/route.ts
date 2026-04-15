import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function POST(request: Request) {
  try {
    const { email, password, full_name, phone, user_type, department_id, location_id } = await request.json()

    console.log("[v0] Registration attempt:", { email, user_type, has_department: !!department_id, location_id })

    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Validate required fields
    if (!email || !password || !full_name || !location_id) {
      return NextResponse.json(
        {
          error: "Missing required fields",
          errorDetails: {
            type: "VALIDATION_ERROR",
            message: "Email, password, full name, and location are required",
          },
        },
        { status: 400 },
      )
    }

    // Validate department for staff users
    if (user_type === "staff" && !department_id) {
      return NextResponse.json(
        {
          error: "Department required for staff",
          errorDetails: {
            type: "VALIDATION_ERROR",
            message: "Staff members must have a department",
          },
        },
        { status: 400 },
      )
    }

    // Create auth user
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    })

    if (authError) {
      console.error("[v0] Auth error:", authError)
      return NextResponse.json(
        {
          error: authError.message,
          errorDetails: {
            type: "AUTH_ERROR",
            message: authError.message,
            hint: "Please check your email and password",
          },
        },
        { status: 400 },
      )
    }

    if (!authData.user) {
      return NextResponse.json({ error: "Failed to create user" }, { status: 500 })
    }

    // Get client role (default for new registrations)
    const { data: role, error: roleError } = await supabaseAdmin
      .from("roles")
      .select("id")
      .eq("name", "client")
      .single()

    if (roleError) {
      console.error("[v0] Role lookup error:", roleError)
    }

    const profileData = {
      id: authData.user.id,
      email,
      full_name,
      phone: phone || null,
      role_id: role?.id || 11, // Default to client role (id: 11)
      department_id: user_type === "staff" && department_id ? Number(department_id) : null,
      location_id: Number(location_id),
      user_type: user_type || "staff",
      is_active: false, // Requires admin approval
    }

    console.log("[v0] Creating profile:", profileData)

    const { error: profileError } = await supabaseAdmin.from("user_profiles").insert(profileData)

    if (profileError) {
      console.error("[v0] Profile creation error:", profileError)
      // Rollback: delete auth user
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id)
      return NextResponse.json(
        {
          error: "Database error creating new user",
          errorDetails: {
            type: "PROFILE_ERROR",
            message: profileError.message,
            code: profileError.code,
            details: profileError.details,
            hint: profileError.hint || "Please contact your administrator",
          },
        },
        { status: 500 },
      )
    }

    console.log("[v0] Registration successful:", email)

    return NextResponse.json({
      success: true,
      message: "Registration successful. Please wait for admin activation.",
      user: { email, full_name },
    })
  } catch (error: any) {
    console.error("[v0] Registration error:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        errorDetails: {
          type: "SERVER_ERROR",
          message: error.message,
        },
      },
      { status: 500 },
    )
  }
}
