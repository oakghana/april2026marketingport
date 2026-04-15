"use server"

import { createClient } from "@/lib/supabase/server"

export async function setupTestUsers() {
  try {
    const supabase = await createClient()

    // Test users to create
    const testUsers = [
      {
        email: "ohemengappiah@qccgh.com",
        password: "ghana",
        full_name: "Ohemeng Appiah",
        phone: "+233-24-123-4567",
        role: "admin",
        department: "Administration",
        location: "Head Office",
        user_type: "staff",
      },
      {
        email: "yp@gmail.com",
        password: "password",
        full_name: "Test User",
        phone: "+233-24-987-6543",
        role: "marketing-regional",
        department: "Marketing",
        location: "Kumasi Branch",
        user_type: "staff",
      },
    ]

    const results = []

    for (const user of testUsers) {
      console.log("[v0] Setting up user:", user.email)

      // Get role, department, and location IDs
      const { data: role, error: roleError } = await supabase.from("roles").select("id").eq("name", user.role).single()

      const { data: department, error: deptError } = await supabase
        .from("departments")
        .select("id")
        .eq("name", user.department)
        .single()

      const { data: location, error: locError } = await supabase
        .from("locations")
        .select("id")
        .eq("name", user.location)
        .single()

      console.log("[v0] Lookup results - Role:", role?.id, "Dept:", department?.id, "Location:", location?.id)

      if (!role || !department || !location) {
        results.push({
          email: user.email,
          success: false,
          error: `Required lookup data not found: ${!role ? "role" : ""} ${!department ? "department" : ""} ${!location ? "location" : ""}`,
        })
        continue
      }

      // Create auth user using admin API
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: user.email,
        password: user.password,
        email_confirm: true,
      })

      if (authError) {
        console.log("[v0] Auth error for", user.email, ":", authError.message)
        // Check if user already exists
        if (authError.message.includes("already registered")) {
          // Try to get existing user
          const { data: existingUsers } = await supabase.auth.admin.listUsers()
          const existingUser = existingUsers?.users.find((u) => u.email === user.email)

          if (existingUser) {
            console.log("[v0] Found existing auth user, updating profile")
            // Update user profile with existing auth user ID
            const { error: profileError } = await supabase.from("user_profiles").upsert({
              id: existingUser.id,
              email: user.email,
              full_name: user.full_name,
              phone: user.phone,
              role_id: role.id,
              department_id: department.id,
              location_id: location.id,
              user_type: user.user_type,
              is_active: true,
            })

            results.push({
              email: user.email,
              success: !profileError,
              error: profileError?.message,
              message: "Updated existing user profile",
            })
          } else {
            results.push({
              email: user.email,
              success: false,
              error: "User exists in auth but couldn't be found",
            })
          }
        } else {
          results.push({
            email: user.email,
            success: false,
            error: authError.message,
          })
        }
        continue
      }

      console.log("[v0] Created auth user, creating profile")
      // Create user profile linked to auth user
      const { error: profileError } = await supabase.from("user_profiles").insert({
        id: authData.user.id,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        role_id: role.id,
        department_id: department.id,
        location_id: location.id,
        user_type: user.user_type,
        is_active: true,
      })

      if (profileError) {
        console.log("[v0] Profile error:", profileError.message)
      }

      results.push({
        email: user.email,
        success: !profileError,
        error: profileError?.message,
        message: "Created new user and profile",
      })
    }

    return {
      success: true,
      results,
    }
  } catch (error) {
    console.error("[v0] Setup test users error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}
