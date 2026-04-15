import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const sessionSupabase = await createClient()
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const supabase = getSupabaseAdminClient()

    // Get user profile
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, role_id, location_id, roles(name), locations(type)")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ success: false, error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const isHOMarketing = ["marketing-head-office", "marketing-head", "marketing-staff-ho"].includes(roleName)

    if (!isHOMarketing) {
      return NextResponse.json({ success: false, error: "Access denied. HO Marketing only." }, { status: 403 })
    }

    // Fetch protocol requests
    const { data: requests, error: fetchError } = await supabase
      .from("protocol_requests")
      .select("*")
      .order("created_at", { ascending: false })

    if (fetchError) {
      console.error("[Protocol API] Fetch error:", fetchError)
      return NextResponse.json({ 
        success: false, 
        error: "Failed to fetch protocol requests",
        details: fetchError.message 
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      requests: requests || [],
    })
  } catch (error: any) {
    console.error("[Protocol API] Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const sessionSupabase = await createClient()
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const supabase = getSupabaseAdminClient()
    const body = await request.json()

    // Get user profile
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, role_id, full_name, email, roles(name)")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ success: false, error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const isHOMarketing = ["marketing-head-office", "marketing-head", "marketing-staff-ho"].includes(roleName)

    if (!isHOMarketing) {
      return NextResponse.json({ success: false, error: "Access denied. HO Marketing only." }, { status: 403 })
    }

    // Generate request number
    const requestNumber = `PROT-${new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14)}-${Math.floor(Math.random() * 1000).toString().padStart(3, "0")}`

    // Insert protocol request
    const { data: newRequest, error: insertError } = await supabase
      .from("protocol_requests")
      .insert({
        request_number: requestNumber,
        requester_id: authUser.id,
        requester_name: userProfile.full_name || body.requester_name,
        requester_email: userProfile.email || body.requester_email,
        requester_phone: body.requester_phone,
        request_type: body.request_type,
        event_name: body.event_name,
        event_date: body.event_date,
        event_time: body.event_time,
        event_location: body.event_location,
        number_of_guests: body.number_of_guests || 0,
        vip_guests: body.vip_guests,
        special_requirements: body.special_requirements,
        budget_estimate: body.budget_estimate,
        status: "pending",
      })
      .select()
      .single()

    if (insertError) {
      console.error("[Protocol API] Insert error:", insertError)
      return NextResponse.json({ 
        success: false, 
        error: "Failed to create protocol request",
        details: insertError.message 
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: newRequest,
      message: "Protocol request created successfully",
    })
  } catch (error: any) {
    console.error("[Protocol API] POST error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
