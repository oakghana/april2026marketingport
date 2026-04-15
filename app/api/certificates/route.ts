import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient, createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const sessionSupabase = await createClient()
    const adminSupabase = getSupabaseAdminClient()

    const {
      data: { user },
    } = await sessionSupabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const estimateId = searchParams.get("estimate_id")
    const status = searchParams.get("status")
    const limit = parseInt(searchParams.get("limit") || "50")

    // Build query
    let query = adminSupabase
      .from("service_certificates")
      .select(`
        *,
        estimate:estimates_table(id, jcr_number, status),
        prepared_by_user:user_profiles!prepared_by(id, full_name, email)
      `)
      .order("created_at", { ascending: false })
      .limit(limit)

    if (estimateId) {
      query = query.eq("estimate_id", estimateId)
    }

    if (status) {
      query = query.eq("status", status)
    }

    const { data: certificates, error } = await query

    if (error) {
      console.error("[Certificates API] Error fetching certificates:", error)
      throw error
    }

    return NextResponse.json({
      success: true,
      data: certificates || [],
    })
  } catch (error: any) {
    console.error("[Certificates API] Error in GET:", error)
    return NextResponse.json({ error: error.message || "Failed to fetch certificates" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const sessionSupabase = await createClient()
    const adminSupabase = getSupabaseAdminClient()

    const {
      data: { user },
    } = await sessionSupabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const {
      estimate_id,
      pest_request_id,
      client_id,
      client_name,
      client_contact,
      client_email,
      client_location,
      house_number,
      service_against = [],
      chemical_treatments = [],
      services_effective_from,
      services_effective_to,
      license_number = "EPA/CCMC/GAR/LCO-697/25",
      notes,
    } = body

    // Validate required fields
    if (!client_name) {
      return NextResponse.json({ error: "Client name is required" }, { status: 400 })
    }

    // If estimate_id provided, fetch estimate details to pre-populate
    let estimateData = null
    if (estimate_id) {
      const { data: estimate } = await adminSupabase
        .from("estimates_table")
        .select(`
          *,
          pest_request:pest_requests(id, custom_client_name, client_contact, requester_email, location_id),
          client:clients(id, name, email, phone, address, gps_location)
        `)
        .eq("id", estimate_id)
        .single()

      estimateData = estimate
    }

    // Build certificate data
    const certificateData: any = {
      estimate_id: estimate_id || null,
      pest_request_id: pest_request_id || estimateData?.pest_request_id || null,
      client_id: client_id || estimateData?.client_id || null,
      client_name: client_name || estimateData?.client?.name || estimateData?.pest_request?.custom_client_name || "Unknown Client",
      client_contact: client_contact || estimateData?.client?.phone || estimateData?.pest_request?.client_contact || "",
      client_email: client_email || estimateData?.client?.email || estimateData?.pest_request?.requester_email || "",
      client_location: client_location || estimateData?.client?.address || "",
      house_number: house_number || estimateData?.client?.gps_location || "",
      service_against: JSON.stringify(service_against),
      chemical_treatments: JSON.stringify(chemical_treatments),
      services_effective_from,
      services_effective_to,
      license_number,
      status: "draft",
      prepared_by: user.id,
      notes,
    }

    const { data: certificate, error } = await adminSupabase
      .from("service_certificates")
      .insert(certificateData)
      .select(`
        *,
        estimate:estimates_table(id, jcr_number),
        prepared_by_user:user_profiles!prepared_by(id, full_name, email)
      `)
      .single()

    if (error) {
      console.error("[Certificates API] Error creating certificate:", error)
      throw error
    }

    return NextResponse.json({
      success: true,
      data: certificate,
      message: "Certificate created successfully",
    })
  } catch (error: any) {
    console.error("[Certificates API] Error in POST:", error)
    return NextResponse.json({ error: error.message || "Failed to create certificate" }, { status: 500 })
  }
}
