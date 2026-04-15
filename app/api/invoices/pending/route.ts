import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Get current user for location filtering
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile with location
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("location_id, role")
      .eq("id", user.id)
      .single()

    const userLocationId = userProfile?.location_id
    const isHeadOffice = userProfile?.role === "accounts" || userProfile?.role === "marketing-head"

    // Get all approved pest control estimates that don't have invoices yet
    let query = supabase
      .from("pest_control_estimates")
      .select(
        `
        id,
        estimate_number,
        total_cost,
        status,
        created_at,
        pest_requests!pest_control_estimates_request_id_fkey (
          id,
          request_number,
          client_name,
          client_email,
          client_phone,
          location_id,
          service_type,
          pest_services!pest_requests_service_type_fkey (
            name
          ),
          locations!pest_requests_location_id_fkey (
            id,
            name,
            type
          )
        ),
        clients!pest_control_estimates_client_id_fkey (
          id,
          name,
          email,
          phone,
          location
        )
      `,
      )
      .eq("status", "approved")
      .is("invoice_generated", false)
      .order("created_at", { ascending: false })

    const { data: estimates, error } = await query

    if (error) {
      console.error("Error fetching pending estimates:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Apply location filtering for regional accounts
    let filteredEstimates = estimates || []
    if (!isHeadOffice && userLocationId) {
      filteredEstimates = filteredEstimates.filter(
        (estimate: any) => estimate.pest_requests?.location_id === userLocationId,
      )
    }

    // Format the response
    const pendingInvoices = filteredEstimates.map((estimate: any) => ({
      estimate_id: estimate.id,
      estimate_number: estimate.estimate_number,
      total_cost: estimate.total_cost,
      created_at: estimate.created_at,
      request: {
        id: estimate.pest_requests?.id,
        request_number: estimate.pest_requests?.request_number,
        service_type: estimate.pest_requests?.pest_services?.name,
        location: estimate.pest_requests?.locations,
      },
      client: estimate.clients || {
        name: estimate.pest_requests?.client_name,
        email: estimate.pest_requests?.client_email,
        phone: estimate.pest_requests?.client_phone,
      },
    }))

    return NextResponse.json({
      pending_invoices: pendingInvoices,
      count: pendingInvoices.length,
    })
  } catch (error: any) {
    console.error("Error in pending invoices API:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
