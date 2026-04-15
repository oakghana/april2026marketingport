// Temporary Auth Workaround API Route
// This bypasses the broken Supabase auth.users trigger by creating users manually

import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

export async function POST(request: Request) {
  try {
    const userData = await request.json()
    const { email, password, full_name, role_name, department_name, location_name } = userData

    if (!email || !password) {
      return new Response(JSON.stringify({ error: "Email and password are required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    console.log("Creating user with workaround method")
    console.log("Email:", email)

    // Step 1: Try to create auth user (this should now work with disabled trigger)
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        full_name: full_name || email.split("@")[0],
      },
    })

    if (authError) {
      console.error("Auth user creation still failed:", authError)

      // Fallback: Create profile without auth user
      const { data: fallbackResult, error: fallbackError } = await supabaseAdmin.rpc("create_user_with_profile", {
        p_email: email,
        p_password: password,
        p_full_name: full_name,
        p_role_name: role_name || "staff",
        p_department_name: department_name,
        p_location_name: location_name,
      })

      if (fallbackError) {
        return new Response(
          JSON.stringify({
            error: "Both auth and fallback creation failed",
            details: { authError, fallbackError },
          }),
          {
            status: 500,
            headers: { "Content-Type": "application/json" },
          },
        )
      }

      return new Response(
        JSON.stringify({
          success: true,
          method: "fallback",
          result: fallbackResult,
          message: "User profile created without auth user. Admin intervention required.",
        }),
        {
          headers: { "Content-Type": "application/json" },
        },
      )
    }

    const userId = authData.user?.id
    console.log("Auth user created:", userId)

    // Step 2: Manually create user profile using our function
    const { data: profileData, error: profileError } = await supabaseAdmin.rpc("manual_create_user_profile", {
      p_user_id: userId,
      p_email: email,
      p_full_name: full_name || email.split("@")[0],
      p_role_id: null, // Will use defaults
      p_department_id: null,
      p_location_id: null,
      p_user_type: "staff",
    })

    if (profileError) {
      console.error("Profile creation failed:", profileError)

      // Cleanup: delete the auth user if profile creation failed
      await supabaseAdmin.auth.admin.deleteUser(userId!)

      return new Response(
        JSON.stringify({
          error: "Profile creation failed",
          details: profileError,
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      )
    }

    console.log("User profile created:", profileData)

    return new Response(
      JSON.stringify({
        success: true,
        method: "workaround",
        user: {
          id: userId,
          email: authData.user?.email,
          created_at: authData.user?.created_at,
        },
        profile: profileData,
        message: "User created successfully using workaround method",
      }),
      {
        headers: { "Content-Type": "application/json" },
      },
    )
  } catch (error) {
    console.error("Unexpected error:", error)
    return new Response(
      JSON.stringify({
        error: "Unexpected server error",
        details: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    )
  }
}
