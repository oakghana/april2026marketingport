import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { cookies } from "next/headers"

export async function GET() {
  try {
    const cookieStore = await cookies()
    const supabase = await createClient(cookieStore)

    // Get current user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user's profile with HOD information
    const { data, error } = await supabase
      .from("user_profiles")
      .select(
        `
        id,
        hod_id,
        hod:user_profiles!hod_id(
          id,
          full_name,
          email,
          phone,
          role:roles(name, display_name),
          department:departments(name)
        )
      `
      )
      .eq("id", user.id)
      .single()

    if (error) {
      console.error("[User HOD] Error fetching HOD:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!data.hod) {
      return NextResponse.json({ hod: null, message: "No HOD assigned" })
    }

    return NextResponse.json({
      hod: {
        id: data.hod.id,
        name: data.hod.full_name,
        email: data.hod.email,
        phone: data.hod.phone,
        role: data.hod.role?.display_name || data.hod.role?.name,
        department: data.hod.department?.name,
      },
    })
  } catch (error) {
    console.error("[User HOD] Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
