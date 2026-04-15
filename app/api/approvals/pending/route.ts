import { NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET() {
  try {
    const cookieStore = await cookies()

    // Create a Supabase client with the user's session
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
            } catch {
              // Ignore server component errors
            }
          },
        },
      },
    )

    // Get the authenticated user
    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const adminClient = getSupabaseAdminClient()

    // Get user profile to determine role and location
    const { data: profile, error: profileError } = await adminClient
      .from("user_profiles")
      .select(`
        id,
        role_id,
        location_id,
        department_id,
        roles(name),
        locations(name),
        departments(name)
      `)
      .eq("id", authUser.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 })
    }

    const userRole = (profile.roles as any)?.name
    const userLocation = (profile.locations as any)?.name
    const userLocationId = profile.location_id

    const approvals: any[] = []

    if (userRole === "marketing-head") {
      // Marketing Head: 
      // 1. ALL pending requests from Head Office (regardless of HOD approval) → for review and processing
      // 2. HOD-approved requests from Head Office → for processing and sending to Director
      // 3. Regional requests in read-only mode (except saved estimates)
      // 4. Director-approved requests → for estimates creation

      // Get ALL pending requests from Head Office staff (even if HOD hasn't approved yet)
      const { data: headOfficePendingRequests } = await adminClient
        .from("pest_requests")
        .select(`
          id,
          request_number,
          description,
          status,
          hod_approved,
          marketing_approved,
          marketing_processed_by_head,
          awaiting_marketing_approval,
          hod_approval_date,
          created_at,
          requested_by,
          requester:user_profiles!pest_requests_requested_by_fkey(
            full_name,
            location_id,
            locations!user_profiles_location_id_fkey(name, type, region)
          ),
          estimate_saved,
          jcr_added
        `)
        .eq("status", "pending")
        .eq("marketing_processed_by_head", false)
        .order("created_at", { ascending: false })

      if (headOfficePendingRequests) {
        // Filter to only Head Office locations
        const headOfficeRequests = headOfficePendingRequests.filter((req) => {
          const requesterLocation = (req.requester as any)?.locations
          const locationType = requesterLocation?.type || ""
          const locationName = requesterLocation?.name || ""
          
          return locationType === "head-office" || 
                 locationName?.toLowerCase().includes("head office") || 
                 locationName?.toLowerCase().includes("accra")
        })

        approvals.push(
          ...headOfficeRequests.map((req) => {
            const requesterLocation = (req.requester as any)?.locations?.name
            const hodApproved = req.hod_approved || false
            
            return {
              id: req.id,
              request_number: req.request_number,
              type: "pest",
              title: hodApproved 
                ? "Pest Control Request (HOD Approved)" 
                : "Pest Control Request (Awaiting HOD Approval)",
              description: req.description,
              requester_name: (req.requester as any)?.full_name,
              location: requesterLocation,
              status: req.status,
              hod_approved: hodApproved,
              created_at: req.created_at,
              can_edit: true,
              can_approve: hodApproved, // Can only approve if HOD approved
              can_process_and_send_to_director: hodApproved,
              estimate_saved: req.estimate_saved,
              jcr_added: req.jcr_added,
              is_read_only: !hodApproved, // Read-only until HOD approves
              can_edit_estimate: req.estimate_saved,
              workflow_stage: hodApproved ? "hod_approved" : "awaiting_hod",
              note: hodApproved ? null : "Waiting for HOD approval"
            }
          })
        )
      }

      // Get Director-approved pest requests for estimates creation
      const { data: directorApprovedRequests } = await adminClient
        .from("pest_requests")
        .select(`
          id,
          request_number,
          description,
          status,
          director_approved,
          ready_for_estimates,
          director_approval_date,
          created_at,
          requested_by,
          requester:user_profiles!pest_requests_requested_by_fkey(
            full_name,
            location_id,
            locations(name)
          )
        `)
        .eq("director_approved", true)
        .eq("ready_for_estimates", true)
        .eq("status", "director-approved")
        .order("director_approval_date", { ascending: false })

      if (directorApprovedRequests) {
        approvals.push(
          ...directorApprovedRequests.map((req) => ({
            id: req.id,
            request_number: req.request_number,
            type: "pest",
            title: "Pest Control Request (Director Approved - For Estimates)",
            description: req.description,
            requester_name: (req.requester as any)?.full_name,
            location: (req.requester as any)?.locations?.name,
            status: req.status,
            created_at: req.created_at,
            can_edit: true,
            can_approve: false,
            can_create_estimate: true,
            estimate_saved: false,
            jcr_added: false,
            is_read_only: false,
            workflow_stage: "director_approved"
          }))
        )
      }

      // Get regional requests for read-only viewing (except saved estimates)
      const { data: regionalRequests } = await adminClient
        .from("pest_requests")
        .select(`
          id,
          request_number,
          description,
          status,
          hod_approved,
          marketing_approved,
          created_at,
          requested_by,
          requester:user_profiles!pest_requests_requested_by_fkey(
            full_name,
            location_id,
            locations(name)
          ),
          estimate_saved,
          jcr_added
        `)
        .eq("hod_approved", true)
        .neq("requester.locations.type", "head-office")
        .order("hod_approval_date", { ascending: false })

      if (regionalRequests) {
        approvals.push(
          ...regionalRequests.map((req) => ({
            id: req.id,
            request_number: req.request_number,
            type: "pest",
            title: "Pest Control Request (Regional - Read Only)",
            description: req.description,
            requester_name: (req.requester as any)?.full_name,
            location: (req.requester as any)?.locations?.name,
            status: req.status,
            created_at: req.created_at,
            can_edit: false,
            can_approve: false,
            estimate_saved: req.estimate_saved,
            jcr_added: req.jcr_added,
            is_read_only: !req.estimate_saved, // Can edit if estimate is saved
            can_edit_estimate: req.estimate_saved,
            workflow_stage: "regional_view"
          }))
        )
      }

    } else if (userRole === "regional-marketing") {
      // Regional Marketing: Can see and approve ALL requests from their location/region
      // No HOD approval gate required for regional offices
      
      const { data: regionalRequests } = await adminClient
        .from("pest_requests")
        .select(`
          id,
          request_number,
          description,
          status,
          hod_approved,
          marketing_approved,
          hod_approval_date,
          created_at,
          requested_by,
          requester:user_profiles!pest_requests_requested_by_fkey(
            full_name,
            location_id,
            locations!user_profiles_location_id_fkey(name, type, region)
          ),
          estimate_saved,
          jcr_added
        `)
        .eq("status", "pending")
        .eq("marketing_approved", false)
        .order("created_at", { ascending: false })

      if (regionalRequests) {
        // Filter to only requester's location
        const locationFilteredRequests = regionalRequests.filter((req) => {
          const requesterLocationId = (req.requester as any)?.location_id
          return requesterLocationId === userLocationId
        })

        approvals.push(
          ...locationFilteredRequests.map((req) => {
            const hodApproved = req.hod_approved || false
            
            return {
              id: req.id,
              request_number: req.request_number,
              type: "pest",
              title: hodApproved 
                ? "Pest Control Request (HOD Approved)" 
                : "Pest Control Request (Pending)",
              description: req.description,
              requester_name: (req.requester as any)?.full_name,
              location: (req.requester as any)?.locations?.name,
              status: req.status,
              hod_approved: hodApproved,
              created_at: req.created_at,
              can_edit: true,
              can_approve: true, // Regional marketing can approve without HOD approval
              estimate_saved: req.estimate_saved,
              jcr_added: req.jcr_added,
              is_read_only: false,
              can_edit_estimate: true,
              workflow_stage: "regional_pending",
              note: hodApproved ? "HOD Approved - Ready for processing" : "Can be processed without HOD approval"
            }
          })
        )
      }

      // Also include non-staff requests for their region
      const { data: nonStaffRequests } = await adminClient
        .from("pest_requests")
        .select(`
          id,
          request_number,
          description,
          requester_email,
          custom_location_name,
          status,
          created_at
        `)
        .eq("is_from_non_staff", true)
        .eq("status", "pending")
        .order("created_at", { ascending: false })

      if (nonStaffRequests) {
        // Filter by location if possible
        approvals.push(
          ...nonStaffRequests
            .filter(req => req.custom_location_name?.toLowerCase().includes(userLocation?.toLowerCase() || ""))
            .map((req) => ({
              id: req.id,
              request_number: req.request_number,
              type: "pest",
              title: "Pest Control Request (Non-Staff)",
              description: req.description,
              requester_name: req.requester_email,
              location: req.custom_location_name,
              status: req.status,
              created_at: req.created_at,
              can_edit: true,
              can_approve: true,
              estimate_saved: false,
              jcr_added: false,
              is_read_only: false,
              can_edit_estimate: false
            }))
        )
      }
    }

    // Add similar logic for meeting requests and card requests
    // ... (following the same pattern)

    return NextResponse.json({ 
      success: true, 
      approvals,
      user_role: userRole,
      user_location: userLocation
    })

  } catch (error: any) {
    console.error("Error fetching approvals:", error)
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch approvals" },
      { status: 500 }
    )
  }
}
