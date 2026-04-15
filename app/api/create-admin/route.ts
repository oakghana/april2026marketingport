import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export const dynamic = "force-dynamic"

export async function POST() {
  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Admin accounts to create
    const adminAccounts = [
      {
        email: "ohemengappiah@qccgh.com",
        password: "ghana",
        full_name: "Ohemeng Appiah",
        phone: "+233-24-123-4567",
        user_type: "staff",
        is_active: true,
      },
      {
        email: "yp@gmail.com",
        password: "password",
        full_name: "Test User",
        phone: "+233-24-987-6543",
        user_type: "staff",
        is_active: true,
      },
    ]

    const results = []

    // Get the admin role ID
    const { data: adminRole } = await supabase.from("roles").select("id").eq("name", "admin").single()

    // Get a default department and location
    const { data: defaultDept } = await supabase.from("departments").select("id").limit(1).single()

    const { data: defaultLocation } = await supabase.from("locations").select("id").limit(1).single()

    if (!adminRole || !defaultDept || !defaultLocation) {
      return NextResponse.json(
        {
          success: false,
          error: "Database not set up. Please run the 99-complete-setup.sql script first.",
        },
        { status: 400 },
      )
    }

    for (const account of adminAccounts) {
      console.log("[v0] Creating admin account:", account.email)

      const { data: existingUsers } = await supabase.auth.admin.listUsers()
      const existingUser = existingUsers?.users.find((u) => u.email === account.email)

      if (existingUser) {
        console.log("[v0] User already exists, updating profile:", account.email)

        // Update/create profile for existing user
        const { error: profileError } = await supabase.from("user_profiles").upsert(
          {
            id: existingUser.id,
            email: account.email,
            full_name: account.full_name,
            phone: account.phone,
            role_id: adminRole.id,
            department_id: defaultDept.id,
            location_id: defaultLocation.id,
            user_type: account.user_type,
            is_active: account.is_active,
          },
          {
            onConflict: "id",
          },
        )

        results.push({
          email: account.email,
          success: !profileError,
          error: profileError?.message,
          message: "User already exists, profile updated",
        })
        continue
      }

      // Create new auth user
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: account.email,
        password: account.password,
        email_confirm: true,
        user_metadata: {
          full_name: account.full_name,
        },
      })

      if (authError) {
        console.log("[v0] Auth error:", authError.message)
        results.push({
          email: account.email,
          success: false,
          error: authError.message,
        })
        continue
      }

      // Create user profile
      const { error: profileError } = await supabase.from("user_profiles").insert({
        id: authData.user.id,
        email: account.email,
        full_name: account.full_name,
        phone: account.phone,
        role_id: adminRole.id,
        department_id: defaultDept.id,
        location_id: defaultLocation.id,
        user_type: account.user_type,
        is_active: account.is_active,
      })

      results.push({
        email: account.email,
        success: !profileError,
        error: profileError?.message,
        message: "Created new user",
      })
    }

    const allSuccess = results.every((r) => r.success)

    return NextResponse.json({
      success: allSuccess,
      results,
      message: allSuccess ? "All admin accounts created successfully" : "Some accounts failed to create",
    })
  } catch (error) {
    console.error("[v0] Create admin error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error occurred",
      },
      { status: 500 },
    )
  }
}
