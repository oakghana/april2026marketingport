import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import twilio from "twilio"

export async function POST(request: NextRequest) {
  try {
    // Get the authenticated user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { phone } = body

    const adminSupabase = getSupabaseAdminClient()

    // Check if user is admin
    const { data: userProfile } = await adminSupabase
      .from("user_profiles")
      .select("id, role_id, roles!user_profiles_role_id_fkey!inner(name)")
      .eq("id", user.id)
      .single()

    if (!userProfile || (userProfile.roles as any)?.name !== "admin") {
      return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
    }

    if (!phone || !phone.startsWith("+")) {
      return NextResponse.json(
        {
          success: false,
          message: "Valid phone number with country code is required (e.g., +1234567890)",
        },
        { status: 400 }
      )
    }

    // Get Twilio settings
    const { data: twilioSettingsData } = await adminSupabase
      .from("system_settings")
      .select("value")
      .eq("key", "twilio")
      .single()

    if (!twilioSettingsData) {
      return NextResponse.json({
        success: false,
        message: "Twilio settings not configured",
        details: "Please configure Twilio settings before testing",
      })
    }

    const twilioSettings = JSON.parse(twilioSettingsData.value)

    if (!twilioSettings.twilio_account_sid || !twilioSettings.twilio_auth_token || !twilioSettings.twilio_phone_number) {
      return NextResponse.json({
        success: false,
        message: "Incomplete Twilio configuration",
        details: "Missing required Twilio settings (Account SID, Auth Token, or Phone Number)",
      })
    }

    // Create Twilio client
    const client = twilio(twilioSettings.twilio_account_sid, twilioSettings.twilio_auth_token)

    // Send test SMS
    const testTime = new Date().toLocaleString()
    const testMessage = `QCC Marketing App SMS Test - ${testTime}\n\nYour Twilio configuration is working correctly! This is a test message sent from your marketing application.`

    const message = await client.messages.create({
      body: testMessage,
      from: twilioSettings.twilio_phone_number,
      to: phone,
    })

    console.log(`[v0] Test SMS sent successfully to ${phone}, Message SID: ${message.sid}`)

    return NextResponse.json({
      success: true,
      message: "Test SMS sent successfully!",
      details: `Message SID: ${message.sid}. Check your phone for the test message.`,
    })
  } catch (error: any) {
    console.error("[v0] Twilio test error:", error)

    let errorMessage = "Failed to send test SMS"
    let details = error.message

    if (error.code === 20003) {
      errorMessage = "Authentication Error"
      details = "Invalid Account SID or Auth Token"
    } else if (error.code === 21211) {
      errorMessage = "Invalid 'To' Phone Number"
      details = "Please check the phone number format (include country code)"
    } else if (error.code === 21212) {
      errorMessage = "Invalid 'From' Phone Number"
      details = "Please check your Twilio phone number configuration"
    } else if (error.code === 21606) {
      errorMessage = "Phone Number Not Verified"
      details = "The phone number may need to be verified in your Twilio account (trial accounts)"
    }

    return NextResponse.json({
      success: false,
      message: errorMessage,
      details: details,
    })
  }
}
