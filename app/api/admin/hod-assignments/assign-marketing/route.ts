import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function POST(request: Request) {
  try {
    const { client_id, marketing_manager_id } = await request.json()

    if (!client_id || !marketing_manager_id) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    )

    // Update client's assigned marketing manager
    const { error } = await supabaseAdmin
      .from("user_profiles")
      .update({ assigned_marketing_manager_id: marketing_manager_id })
      .eq("id", client_id)

    if (error) {
      console.error("[Assign Marketing] Error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[Assign Marketing] Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
