import { type NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()
    
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      console.error("[Pest Assignment API] Unauthorized - no auth user")
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { requestId, assignedTo, assignedBy, notes, priority } = body

    console.log("[Pest Assignment API] Request received:", {
      requestId,
      assignedToUserId: assignedTo?.userId,
      assignedByUserId: assignedBy?.userId,
      authUserId: authUser.id
    })

    if (!requestId || !assignedTo || !assignedBy) {
      console.error("[Pest Assignment API] Missing required fields:", { requestId, assignedTo, assignedBy })
      return NextResponse.json({ success: false, error: "Missing required fields: requestId, assignedTo, assignedBy" }, { status: 400 })
    }

    // Get user profile to check permissions
    const { data: userProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("id, role_id, location_id, roles!user_profiles_role_id_fkey(name), locations!user_profiles_location_id_fkey(type)")
      .eq("id", authUser.id)
      .single()

    if (profileError || !userProfile) {
      console.error("Error fetching user profile:", profileError)
      return NextResponse.json({ success: false, error: "User profile not found" }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const locationType = (userProfile.locations as any)?.type || ""
    const isHeadOffice = locationType === "head-office"
    const isModuleHead = ["marketing-head", "marketing-head-office"].includes(roleName)
    const isRegionalMarketing = ["marketing-regional", "marketing-staff"].includes(roleName)

    // Verify pest request exists and capture its location
    const { data: pestRequest, error: fetchError } = await supabase
      .from("pest_requests")
      .select("id, location_id, assigned_location_id")
      .eq("id", requestId)
      .single()

    if (fetchError || !pestRequest) {
      console.error("Error fetching pest request:", fetchError)
      return NextResponse.json({ success: false, error: "Pest request not found" }, { status: 404 })
    }

    // Determine request location type. Prefer direct location, then assigned regional location.
    let requestLocationType = ""
    const locationToCheck = pestRequest.location_id ?? pestRequest.assigned_location_id ?? null

    console.log("[Pest Assignment API] Location check:", {
      location_id: pestRequest.location_id,
      assigned_location_id: pestRequest.assigned_location_id,
      locationToCheck
    })

    if (locationToCheck) {
      const { data: locationRecord } = await supabase
        .from("locations")
        .select("id, type")
        .eq("id", locationToCheck)
        .single()
      requestLocationType = locationRecord?.type || ""
      console.log("[Pest Assignment API] Location type from DB:", requestLocationType)
    } else {
      requestLocationType = "head-office"
      console.log("[Pest Assignment API] No location, defaulting to head-office")
    }

    const isHeadOfficeRequest = requestLocationType === "head-office"

    // Permission checks:
    // 1. Head Office Requests: Only module head can assign
    // 2. Regional Requests: Anyone at that region can assign
    // 3. Regional staff cannot see/assign head office requests
    
    if (isHeadOfficeRequest && !isModuleHead) {
      return NextResponse.json({ 
        success: false,
        error: "Only the Head Office Marketing Module Head can assign tasks for head office requests" 
      }, { status: 403 })
    }

    if (isRegionalMarketing && isHeadOfficeRequest) {
      return NextResponse.json({ 
        success: false,
        error: "Regional staff cannot access head office requests" 
      }, { status: 403 })
    }

    // NEW RULE: Head office marketing staff cannot assign regional requests (autonomous regions)
    if (!isHeadOfficeRequest && roleName.includes("marketing") && isHeadOffice && !isModuleHead) {
      return NextResponse.json({ 
        success: false,
        error: "Head office marketing staff cannot assign regional requests. Regional marketing has autonomous control." 
      }, { status: 403 })
    }

    const requestLocationId = locationToCheck

    if (!isHeadOfficeRequest && isRegionalMarketing) {
      // Regional staff can only assign requests from their own location
      if (!requestLocationId || requestLocationId !== userProfile.location_id) {
        return NextResponse.json({ 
          success: false,
          error: "You can only assign requests from your location" 
        }, { status: 403 })
      }
    }

    // Create assignment record using marketing_team_assignments table
    const locationIdForAssignment = requestLocationId

    console.log("[Pest Assignment API] Creating assignment:", {
      request_type: "pest",
      pest_request_id: requestId,
      assigned_to: assignedTo.userId,
      assigned_by: assignedBy.userId,
      location_id: locationIdForAssignment,
    })

    const { data: assignment, error: assignmentError } = await supabase
      .from("marketing_team_assignments")
      .insert({
        request_type: "pest",
        pest_request_id: requestId,
        assigned_to: assignedTo.userId,
        assigned_by: assignedBy.userId,
        location_id: locationIdForAssignment,
        status: "assigned",
        notes: notes || null,
      })
      .select()
      .single()

    if (assignmentError) {
      console.error("[Pest Assignment API] Error creating assignment:", assignmentError)
      console.error("[Pest Assignment API] Error details:", JSON.stringify(assignmentError, null, 2))
      throw assignmentError
    }

    console.log("[Pest Assignment API] Assignment created successfully:", assignment?.id)

    // Update pest request status
    console.log("[Pest Assignment API] Updating pest request status")
    const { error: updateError } = await supabase
      .from("pest_requests")
      .update({
        status: "assigned",
        assigned_to: assignedTo.userId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", requestId)

    if (updateError) {
      console.error("[Pest Assignment API] Error updating pest request:", updateError)
      throw updateError
    }

    console.log("[Pest Assignment API] Assignment completed successfully")
    return NextResponse.json({ 
      success: true, 
      message: `Request assigned to ${assignedTo.name}`,
      data: assignment 
    })
  } catch (error: any) {
    console.error("[Pest Assignment API] Fatal error:", error)
    console.error("[Pest Assignment API] Error message:", error?.message)
    console.error("[Pest Assignment API] Error stack:", error?.stack)
    return NextResponse.json({ 
      success: false,
      error: error?.message || "Failed to assign request" 
    }, { status: 500 })
  }
}
