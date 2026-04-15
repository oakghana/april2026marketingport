import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { password } = await request.json()

    if (!password || password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters long" }, { status: 400 })
    }

    console.log("[v0] Updating password for user:", id)

    const supabase = getSupabaseAdminClient()

    // Check if user exists in user_profiles first
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("id, email")
      .eq("id", id)
      .single()

    if (profileError || !profile) {
      console.error("[v0] User not found in user_profiles:", profileError)
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Update user password using admin client
    const { data, error } = await supabase.auth.admin.updateUserById(id, {
      password: password,
    })

    if (error) {
      console.error("[v0] Error updating password:", error)
      
      // If user doesn't exist in auth.users, provide helpful message
      if (error.message?.includes("not found") || error.message?.includes("User not found")) {
        return NextResponse.json({ 
          error: "Cannot change password: User exists in profiles but not in auth system. Please recreate the user account." 
        }, { status: 404 })
      }
      
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    console.log("[v0] Password updated successfully for user:", id)

    return NextResponse.json({ success: true, message: "Password updated successfully" })
  } catch (error: any) {
    console.error("[v0] Error in password update route:", error)
    return NextResponse.json({ error: error.message || "Failed to update password" }, { status: 500 })
  }
}
