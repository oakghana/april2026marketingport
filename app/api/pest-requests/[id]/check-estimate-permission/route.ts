import { NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"
import { normalizeRoleName } from "@/lib/roles"

/**
 * GET /api/pest-requests/[id]/check-estimate-permission
 * Checks if the current user has permission to generate an estimate for this pest request
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sessionClient = await createClient()
    const adminSupabase = getSupabaseAdminClient()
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

    const pestRequestId = parseInt(resolvedParams.id)
    if (isNaN(pestRequestId)) {
      return NextResponse.json(
        { success: false, error: "Invalid request ID" },
        { status: 400 }
      )
    }

    // Fetch user profile and role/location details
    const { data: userProfile, error: userProfileError } = await adminSupabase
      .from("user_profiles")
      .select(`
        id,
        location_id,
        roles(name),
        locations!user_profiles_location_id_fkey(name, type)
      `)
      .eq("id", user.id)
      .single()

    if (!userProfile || userProfileError) {
      console.error("[Permission Check] User profile error:", userProfileError)
      return NextResponse.json(
        { success: false, error: "Profile not found or incomplete." },
        { status: 404 }
      )
    }

    const normalizedRole = normalizeRoleName((userProfile.roles as any)?.name || "")
    const userLocationId = userProfile.location_id
    const moduleHeadRoles = new Set(["marketing-head", "marketing-head-office"])
    const isModuleHead = moduleHeadRoles.has(normalizedRole)
    const isRegionalMarketing = normalizedRole === "marketing-regional" || normalizedRole === "regional-marketing"

    // Fetch pest request details for assignment/location checks
    const { data: requestRecord, error: requestError } = await adminSupabase
      .from("pest_requests")
      .select("id, location_id, assigned_to")
      .eq("id", pestRequestId)
      .single()

    if (!requestRecord || requestError) {
      console.error("[Permission Check] Pest request lookup error:", requestError)
      return NextResponse.json(
        { success: false, error: "Pest request not found" },
        { status: 404 }
      )
    }

    const { data: assignments } = await adminSupabase
      .from("marketing_team_assignments")
      .select("id")
      .eq("pest_request_id", pestRequestId)
      .eq("assigned_to", user.id)
      .limit(1)

    const isAssigned = !!assignments && assignments.length > 0

    let canGenerate = false
    let reason = "You are not assigned to this request and therefore cannot generate an estimate."

    if (isModuleHead) {
      canGenerate = true
      reason = "Module head override"
    } else if (isAssigned) {
      canGenerate = true
      reason = "User is assigned to this request"
    } else if (isRegionalMarketing && userLocationId === requestRecord.location_id) {
      canGenerate = true
      reason = "Regional marketing staff can work on requests in their location"
    }

    const { data: existingEstimates } = await adminSupabase
      .from("estimates_table")
      .select("id, estimate_number, created_by, user_profiles!estimates_table_created_by_fkey(full_name, email)")
      .eq("pest_request_id", pestRequestId)
      .limit(1)

    const existingEstimate = existingEstimates && existingEstimates.length > 0 ? existingEstimates[0] : null

    // If an estimate already exists, prevent generating another one
    if (existingEstimate) {
      const createdByProfile: any = Array.isArray((existingEstimate as any).user_profiles)
        ? (existingEstimate as any).user_profiles[0]
        : (existingEstimate as any).user_profiles
      const createdByName = createdByProfile?.full_name || createdByProfile?.email || "Another staff member"
      return NextResponse.json({
        success: true,
        data: {
          can_generate: false,
          reason: `An estimate has already been generated for this pest request by ${createdByName}. Estimate Number: ${existingEstimate.estimate_number}`,
          is_module_head: isModuleHead,
          is_assigned: isAssigned,
          existing_estimate_id: existingEstimate.id,
          existing_estimate_number: existingEstimate.estimate_number,
          existing_estimate_created_by: createdByName,
          pest_request_id: pestRequestId,
        },
      })
    }

    return NextResponse.json({
      success: true,
      data: {
        can_generate: canGenerate,
        reason,
        is_module_head: isModuleHead,
        is_assigned: isAssigned,
        existing_estimate_id: null,
        existing_estimate_number: null,
        existing_estimate_created_by: null,
        pest_request_id: pestRequestId,
      },
    })
  } catch (error) {
    console.error("[Permission Check] Unexpected error:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}
