import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  const startTime = Date.now()
  
  try {
    const { email, password } = await request.json()

    const normalizedEmail = email.toLowerCase().trim()

    console.log("[v0] Login attempt for:", normalizedEmail)

    const supabase = await createClient()

    // Authenticate with Supabase Auth
    const authStart = Date.now()
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    })
    console.log(`[v0] Auth check took ${Date.now() - authStart}ms`)

    if (authError) {
      console.log("[v0] Auth error:", authError.message)

      return NextResponse.json(
        {
          error: "Authentication failed",
          errorDetails: {
            type: "AUTH_ERROR",
            code: authError.code || "auth_error",
            message: authError.message,
            field: "credentials",
            hint: "Please check your email and password. If you're a new user, contact your administrator to activate your account.",
          },
        },
        { status: 401 },
      )
    }

    console.log("[v0] Auth successful for user:", authData.user.id)

    const supabaseAdmin = getSupabaseAdminClient()

    // Optimized query - only fetch needed fields for login validation
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .select(`
        id,
        email,
        full_name,
        phone,
        staff_number,
        role_id,
        department_id,
        location_id,
        rank,
        user_type,
        head_of_department_id,
        is_active,
        role:roles!inner(name, display_name)
      `)
      .eq("id", authData.user.id)
      .limit(1)
      .single()

    if (profileError) {
      console.log("[v0] Profile fetch error:", profileError.message)

      return NextResponse.json(
        {
          error: "Profile not found",
          errorDetails: {
            type: "PROFILE_ERROR",
            code: profileError.code,
            message: profileError.message,
            field: "user_profiles",
            hint: "Your account exists but has no profile. Please contact your administrator to set up your profile.",
          },
        },
        { status: 404 },
      )
    }

    console.log("[v0] Profile loaded successfully for:", profile.email)

    // ✅ PERFORMANCE: Check if account is active before allowing login
    if (!profile.is_active) {
      console.log("[v0] Login blocked: Account inactive for:", profile.email)
      
      // Sign out the user to clean up session
      await supabase.auth.signOut()
      
      return NextResponse.json(
        {
          error: "Account not activated",
          errorDetails: {
            type: "INACTIVE_ACCOUNT",
            code: "account_inactive",
            message: "Your account is pending administrator approval or has been deactivated.",
            field: "is_active",
            hint: "Please contact your administrator to activate your account. New accounts require approval before access is granted.",
          },
        },
        { status: 403 },
      )
    }

    const role = Array.isArray(profile.role) ? profile.role[0] : profile.role
    const roleName = role?.name || "staff" // Default to staff if no role found

    // Return optimized user data - AuthContext will fetch full profile with joins
    const userData = {
      id: profile.id,
      email: profile.email,
      full_name: profile.full_name,
      phone: profile.phone,
      staff_number: profile.staff_number,
      role_id: profile.role_id,
      role: roleName, // Add role name for frontend routing
      department_id: profile.department_id,
      location_id: profile.location_id,
      rank: profile.rank,
      user_type: profile.user_type,
      head_of_department_id: profile.head_of_department_id,
      is_active: profile.is_active,
    }

    console.log("[v0] Login successful with role:", roleName, "for:", userData.email, `(Total: ${Date.now() - startTime}ms)`)

    return NextResponse.json({ user: userData })
  } catch (error: any) {
    console.error("[v0] Login error:", error)

    return NextResponse.json(
      {
        error: "Internal server error",
        errorDetails: {
          type: "SERVER_ERROR",
          code: error?.code || "internal_error",
          message: error?.message || "An unexpected error occurred",
          hint: "Please try again. If the problem persists, contact your system administrator.",
        },
      },
      { status: 500 },
    )
  }
}
