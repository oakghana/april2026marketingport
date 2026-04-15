import { NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

/**
 * POST /api/pest-requests/[id]/self-assign
 * Allows marketing module heads to assign a request to themselves
 * This enables them to work on requests even when not initially assigned
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sessionClient = await createClient()
    const supabase = getSupabaseAdminClient()
    const resolvedParams = await params

    // Authenticate user
    const {
      data: { user },
    } = await sessionClient.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      )
    }

    const pestRequestId = resolvedParams.id

    // Get user profile with role
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, location_id, role_id, roles!user_profiles_role_id_fkey!inner(name), locations!user_profiles_location_id_fkey!inner(type)")
      .eq("id", user.id)
      .single()

    if (!userProfile) {
      return NextResponse.json(
        { success: false, error: "Profile not found" },
        { status: 404 }
      )
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const locationType = (userProfile.locations as any)?.type || ""
    const isHeadOfficeMarketing = ["marketing-head", "marketing-head-office", "marketing-staff-ho"].includes(roleName)
    const isModuleHead = ["marketing-head"].includes(roleName)

    // Only module heads can self-assign
    if (!isModuleHead) {
      return NextResponse.json(
        { success: false, error: "Only module heads can self-assign requests" },
        { status: 403 }
      )
    }

    // Get the pest request
    const { data: pestRequest, error: fetchError } = await supabase
      .from("pest_requests")
      .select("id, assigned_location_id")
      .eq("id", pestRequestId)
      .single()

    if (fetchError || !pestRequest) {
      return NextResponse.json(
        { success: false, error: "Request not found" },
        { status: 404 }
      )
    }

    // Update the request assignment
    const { error: updateError } = await supabase
      .from("pest_requests")
      .update({
        assigned_to: user.id,
      })
      .eq("id", pestRequestId)

    if (updateError) {
      console.error("[Self-Assign] Error updating request:", updateError)
      return NextResponse.json(
        { success: false, error: "Failed to assign request" },
        { status: 500 }
      )
    }

    // Update marketing_team_assignments
    const { error: assignmentError } = await supabase
      .from("marketing_team_assignments")
      .upsert({
        pest_request_id: pestRequestId,
        assigned_to: user.id,
        assigned_by: user.id, // Module head assigns to self
        assigned_at: new Date().toISOString(),
        notes: "Self-assigned by module head",
      }, {
        onConflict: "pest_request_id",
      })

    if (assignmentError) {
      console.error("[Self-Assign] Error updating assignment:", assignmentError)
      // Don't fail the request if assignment tracking fails
    }

    console.log(`[Self-Assign] Request ${pestRequestId} assigned to ${user.id}`)

    return NextResponse.json({
      success: true,
      message: "Request successfully assigned to you",
      data: {
        pest_request_id: pestRequestId,
        assigned_to: user.id,
      },
    })
  } catch (error) {
    console.error("[Self-Assign] Unexpected error:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}
