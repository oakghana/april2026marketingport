import { NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET() {
  try {
    const cookieStore = await cookies()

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
            } catch {}
          },
        },
      },
    )

    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const adminClient = getSupabaseAdminClient()

    // Get user profile to verify director role
    const { data: profile, error: profileError } = await adminClient
      .from("user_profiles")
      .select(`
        id,
        role_id,
        roles(name)
      `)
      .eq("id", authUser.id)
      .single()

    if (profileError || !profile || (profile.roles as any)?.name !== "director") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const approvals: any[] = []

    // Get requests that need director approval:
    // 1. Head Office Marketing processed requests (from Marketing Head)
    // 2. Flight/Hotel requests from Head Office Marketing (direct to Director)

    // Flight requests from Head Office Marketing → Director
    const { data: flightRequests } = await adminClient
      .from("flight_requests") // Assuming this table exists
      .select(`
        id,
        request_number,
        destination,
        departure_date,
        return_date,
        purpose,
        status,
        marketing_processed,
        director_approved,
        created_at,
        requested_by,
        requester:user_profiles!flight_requests_requested_by_fkey(
          full_name,
          location_id,
          locations(name)
        )
      `)
      .eq("marketing_processed", true)
      .eq("director_approved", false)
      .eq("status", "pending-director")
      .order("created_at", { ascending: false })

    if (flightRequests) {
      approvals.push(
        ...flightRequests.map((req) => ({
          id: req.id,
          request_number: req.request_number,
          type: "flight",
          title: `Flight Request - ${req.destination}`,
          description: `${req.purpose} | ${req.departure_date} to ${req.return_date}`,
          requester_name: (req.requester as any)?.full_name,
          location: (req.requester as any)?.locations?.name,
          created_at: req.created_at,
          source: "head-office-marketing"
        }))
      )
    }

    // Hotel requests from Head Office Marketing → Director
    const { data: hotelRequests, error: hotelError } = await adminClient
      .from("hotel_requests")
      .select(`
        id,
        request_number,
        hotel_name,
        city as hotel_location,
        check_in_date,
        check_out_date,
        room_type,
        status,
        created_at,
        requested_by,
        requester:user_profiles!hotel_requests_requested_by_fkey(
          full_name,
          location_id
        )
      `)
      .eq("status", "pending-director")
      .order("created_at", { ascending: false })

    if (hotelRequests && hotelRequests.length > 0) {
      approvals.push(
        ...hotelRequests.map((req: any) => ({
          id: req.id,
          request_number: req.request_number,
          type: "hotel",
          title: `Hotel Request - ${req.hotel_name}`,
          description: `${req.room_type || 'Room'} | ${req.check_in_date} to ${req.check_out_date}`,
          requester_name: req.requester?.full_name,
          location: req.hotel_location || "Unknown Location",
          created_at: req.created_at,
          source: "head-office-marketing"
        }))
      )
    }

    // Head Office Marketing processed requests → Director
    const { data: marketingProcessedRequests } = await adminClient
      .from("pest_requests")
      .select(`
        id,
        request_number,
        description,
        status,
        marketing_approved,
        marketing_processed_by_head,
        director_approved,
        created_at,
        requested_by,
        requester:user_profiles!pest_requests_requested_by_fkey(
          full_name,
          location_id,
          locations(name)
        )
      `)
      .eq("marketing_processed_by_head", true)
      .eq("director_approved", false)
      .eq("status", "pending-director")
      .order("created_at", { ascending: false })

    if (marketingProcessedRequests) {
      approvals.push(
        ...marketingProcessedRequests.map((req) => ({
          id: req.id,
          request_number: req.request_number,
          type: "pest",
          title: "Pest Control Request (Marketing Processed)",
          description: req.description,
          requester_name: (req.requester as any)?.full_name,
          location: (req.requester as any)?.locations?.name,
          created_at: req.created_at,
          source: "head-office-marketing"
        }))
      )
    }

    // Similar logic for meeting and card requests processed by Marketing Head
    // ... (add more request types as needed)

    return NextResponse.json({ 
      success: true, 
      approvals,
      total: approvals.length
    })

  } catch (error: any) {
    console.error("Error fetching director approvals:", error)
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch director approvals" },
      { status: 500 }
    )
  }
}
