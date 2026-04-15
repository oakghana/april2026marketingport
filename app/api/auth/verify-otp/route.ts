import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function POST(request: Request) {
  try {
    const { email, token } = await request.json()

    if (!email || !token) {
      return NextResponse.json({ error: "Email and OTP code are required" }, { status: 400 })
    }

    // Verify the OTP token with Supabase
    const { data: authData, error: authError } = await supabaseAdmin.auth.verifyOtp({
      email,
      token,
      type: "email",
    })

    if (authError || !authData.user) {
      return NextResponse.json(
        {
          error: "Invalid or expired OTP code",
          errorDetails: {
            type: "OTP_VERIFICATION_ERROR",
            message: authError?.message || "Invalid OTP code",
            hint: "Please check the code and try again, or request a new OTP",
          },
        },
        { status: 400 },
      )
    }

    // Fetch user profile with role information
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .select(
        `
        id,
        full_name,
        email,
        phone,
        is_active,
        role_id,
        department_id,
        location_id,
        roles!user_profiles_role_id_fkey!inner(id, name, display_name),
        departments(id, name),
        locations(id, name, region)
      `,
      )
      .eq("id", authData.user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json(
        {
          error: "User profile not found",
          errorDetails: {
            type: "PROFILE_NOT_FOUND",
            message: "Your account exists but profile is incomplete",
            hint: "Please contact your administrator",
          },
        },
        { status: 404 },
      )
    }

    // Cast relations to proper types (Supabase returns objects for single relations)
    const roleData = profile.roles as unknown as { id: any; name: any; display_name: any } | null
    const deptData = profile.departments as unknown as { id: any; name: any } | null
    const locData = profile.locations as unknown as { id: any; name: any; region: any } | null

    return NextResponse.json({
      success: true,
      user: {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        phone: profile.phone,
        role_id: profile.role_id,
        role: roleData?.name,
        role_display: roleData?.display_name,
        department_id: profile.department_id,
        department: deptData?.name,
        location_id: profile.location_id,
        location: locData?.name,
        region: locData?.region,
        is_active: profile.is_active,
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      {
        error: "Failed to verify OTP",
        errorDetails: {
          type: "SERVER_ERROR",
          message: error.message,
        },
      },
      { status: 500 },
    )
  }
}
