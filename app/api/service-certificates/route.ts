import { NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"
import { normalizeRoleName } from "@/lib/roles"

const ALLOWED_ROLES = new Set([
  "admin",
  "director",
  "marketing-head",
  "marketing-head-office",
  "marketing-staff",
  "marketing-staff-ho",
  "regional-marketing",
  "hod",
])

const CERTIFICATE_SELECT = `
  *,
  estimate:estimates_table!service_certificates_estimate_id_fkey(
    id,
    estimate_number,
    jcr_number,
    total_amount,
    location_id,
    pest_request_id,
    location:locations!estimates_table_location_id_fkey(id, name, type, region)
  ),
  prepared_by_profile:user_profiles!service_certificates_prepared_by_fkey(id, full_name, email),
  approved_by_profile:user_profiles!service_certificates_approved_by_fkey(id, full_name, email)
`

interface ServiceCertificatePayload {
  estimateId: string
  servicesEffectiveFrom?: string
  servicesEffectiveTo?: string
  serviceAgainst?: string[]
  chemicalTreatments?: any[]
  clientContact?: string
  clientEmail?: string
  clientLocation?: string
  houseNumber?: string
  notes?: string
  licenseNumber?: string
  status?: string
  mdSignatureUrl?: string
}

export async function GET(request: NextRequest) {
  try {
    const sessionClient = await createClient()
    const adminClient = getSupabaseAdminClient()

    const {
      data: { user },
    } = await sessionClient.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: userProfile } = await adminClient
      .from("user_profiles")
      .select("id, roles(name)")
      .eq("id", user.id)
      .single()

    const normalizedRole = normalizeRoleName((userProfile?.roles as any)?.name || "")

    if (!ALLOWED_ROLES.has(normalizedRole)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const estimateId = searchParams.get("estimateId")
    const clientEmail = searchParams.get("clientEmail")
    const search = searchParams.get("search")?.trim()
    const page = Math.max(Number(searchParams.get("page") || 1), 1)
    const perPage = Math.min(Math.max(Number(searchParams.get("perPage") || 20), 1), 100)
    const from = (page - 1) * perPage
    const to = from + perPage - 1

    let query = adminClient
      .from("service_certificates")
      .select(CERTIFICATE_SELECT, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to)

    if (status) {
      query = query.eq("status", status)
    }

    if (estimateId) {
      query = query.eq("estimate_id", estimateId)
    }

    if (clientEmail) {
      query = query.ilike("client_email", `%${clientEmail}%`)
    }

    if (search) {
      query = query.or(
        `certificate_number.ilike.%${search}%,client_name.ilike.%${search}%,client_location.ilike.%${search}%`
      )
    }

    const { data, error, count } = await query

    if (error) {
      throw error
    }

    return NextResponse.json({
      success: true,
      data: data ?? [],
      pagination: {
        page,
        perPage,
        total: count ?? data?.length ?? 0,
      },
    })
  } catch (error: any) {
    console.error("[Service Certificates] GET error", error)
    return NextResponse.json({ error: "Failed to fetch certificates" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // FIRST: Capture raw request body before any processing
    const rawBody = await request.text()
    console.log("[Service Certificates] RAW REQUEST BODY:", rawBody)
    
    let payload: ServiceCertificatePayload
    try {
      payload = JSON.parse(rawBody)
      console.log("[Service Certificates] PARSED PAYLOAD:", {
        estimateId: payload.estimateId,
        estimateIdType: typeof payload.estimateId,
        estimateIdValue: JSON.stringify(payload.estimateId),
        mdSignatureUrl: payload.mdSignatureUrl,
        mdSignatureUrlType: typeof payload.mdSignatureUrl,
        allKeys: Object.keys(payload)
      })
    } catch (parseError) {
      console.error("[Service Certificates] JSON PARSE ERROR:", parseError)
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 })
    }

    // CRITICAL: Validate estimateId immediately after parsing
    if (!payload.estimateId || 
        payload.estimateId === 'undefined' || 
        payload.estimateId === 'null' ||
        payload.estimateId.trim() === '') {
      console.error("[Service Certificates] INVALID ESTIMATE ID AT ENTRY:", {
        received: payload.estimateId,
        type: typeof payload.estimateId,
        fullPayload: payload
      })
      return NextResponse.json({ 
        error: "Invalid estimate ID provided",
        received: payload.estimateId,
        hint: "estimateId must be a valid UUID string"
      }, { status: 400 })
    }

    const sessionClient = await createClient()
    const adminClient = getSupabaseAdminClient()

    const {
      data: { user },
    } = await sessionClient.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: userProfile } = await adminClient
      .from("user_profiles")
      .select("id, roles(name)")
      .eq("id", user.id)
      .single()

    const normalizedRole = normalizeRoleName((userProfile?.roles as any)?.name || "")

    if (!ALLOWED_ROLES.has(normalizedRole)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Check if certificate already exists for estimate
    const { data: existingCert } = await adminClient
      .from("service_certificates")
      .select("*")
      .eq("estimate_id", payload.estimateId)
      .maybeSingle()

    if (existingCert) {
      return NextResponse.json({ success: true, data: existingCert, alreadyExists: true })
    }

    // Validate estimateId before querying
    if (!payload.estimateId || payload.estimateId === 'undefined' || payload.estimateId === 'null') {
      return NextResponse.json({ 
        error: "Invalid estimate ID provided",
        received: payload.estimateId 
      }, { status: 400 })
    }

    const { data: estimate, error: estimateError } = await adminClient
      .from("estimates_table")
      .select(
        `
        *,
        client:clients!estimates_table_client_id_fkey(*),
        location:locations!estimates_table_location_id_fkey(*)
      `
      )
      .eq("id", payload.estimateId)
      .single()

    if (estimateError || !estimate) {
      console.error("[Service Certificates] Estimate fetch error:", estimateError)
      return NextResponse.json({ 
        error: "Estimate not found",
        details: estimateError?.message 
      }, { status: 404 })
    }

    // Log the estimate data to debug UUID issues
    console.log("[Service Certificates] Estimate data:", {
      id: estimate.id,
      pest_request_id: estimate.pest_request_id,
      pest_request_id_type: typeof estimate.pest_request_id,
      client_id: estimate.client_id,
      location_id: estimate.location_id
    })

    // Allow certificate generation for approved estimates or estimates sent to accounts (including regional)
    const estimateStatus = (estimate.status || "").toLowerCase()
    const allowedStatuses = ["approved", "sent_to_accounts", "sent-to-accounts", "sent_to_regional_accounts", "sent-to-regional-accounts", "invoice_generated"]
    if (!allowedStatuses.includes(estimateStatus)) {
      return NextResponse.json({ 
        error: "Only approved estimates or estimates sent to accounts can produce certificates" 
      }, { status: 400 })
    }

    if (!estimate.jcr_number) {
      return NextResponse.json({ error: "Assign a JCR number before generating a certificate" }, { status: 400 })
    }

    let clientContact = payload.clientContact || estimate.client?.contact_person || estimate.client?.phone || ""
    let clientEmail = payload.clientEmail || estimate.client?.email || estimate.client_email || ""
    let clientLocation =
      payload.clientLocation || (estimate.location as any)?.name || estimate.location_name || "Head Office"
    const houseNumber = payload.houseNumber || estimate.client?.address || estimate.house_number || ""

    const servicesEffectiveFrom = payload.servicesEffectiveFrom
      ? new Date(payload.servicesEffectiveFrom)
      : new Date(estimate.created_at || Date.now())
    const servicesEffectiveTo = payload.servicesEffectiveTo
      ? new Date(payload.servicesEffectiveTo)
      : new Date(new Date(servicesEffectiveFrom).setMonth(servicesEffectiveFrom.getMonth() + 3))

    const rawItems = Array.isArray(estimate.chemicals_used) ? estimate.chemicals_used : []
    const chemicalTreatments =
      payload.chemicalTreatments && Array.isArray(payload.chemicalTreatments) && payload.chemicalTreatments.length
        ? payload.chemicalTreatments
        : buildChemicalTreatments(rawItems)

    const serviceAgainst =
      payload.serviceAgainst && payload.serviceAgainst.length
        ? payload.serviceAgainst
        : buildServiceAgainst(estimate, rawItems)

    const insertPayload: any = {
      estimate_id: estimate.id,
      // Explicitly set client_id to null - clients table uses INTEGER ids but service_certificates expects UUID
      // This prevents any "undefined" string from being passed
      client_id: null,
      client_name: estimate.client?.name || estimate.client_name || "Unknown Client",
      client_contact: clientContact,
      client_email: clientEmail,
      client_location: clientLocation,
      house_number: houseNumber,
      service_against: serviceAgainst,
      chemical_treatments: chemicalTreatments,
      services_effective_from: servicesEffectiveFrom.toISOString().slice(0, 10),
      services_effective_to: servicesEffectiveTo.toISOString().slice(0, 10),
      license_number: payload.licenseNumber || estimate.license_number || "EPA/CCMC/GAR/LCO-697/25",
      status: payload.status || (estimate.jcr_number ? "approved" : "draft"),
      prepared_by: user.id,
      approved_by: null, // Explicitly null to avoid undefined errors
      metadata: {
        estimate_number: estimate.estimate_number,
        jcr_number: estimate.jcr_number,
        source: "estimate"
      },
      notes: payload.notes || estimate.notes || null,
    }

    // Only include optional UUID fields if they have valid values (avoid \"undefined\" UUID error)
    if (estimate.pest_request_id && 
        estimate.pest_request_id !== 'undefined' && 
        estimate.pest_request_id !== 'null' &&
        typeof estimate.pest_request_id === 'string' &&
        estimate.pest_request_id.length > 0) {
      insertPayload.pest_request_id = estimate.pest_request_id
    }
    
    // Only include MD signature if provided and not undefined/null/empty
    const mdSigUrl = (payload as any).mdSignatureUrl
    if (mdSigUrl && 
        mdSigUrl !== 'undefined' && 
        mdSigUrl !== 'null' &&
        typeof mdSigUrl === 'string' &&
        mdSigUrl.trim().length > 0) {
      insertPayload.managing_director_signature_url = mdSigUrl
    }

    // Log the insert payload for debugging
    console.log("[Service Certificates] Insert payload:", {
      estimate_id: insertPayload.estimate_id,
      pest_request_id: insertPayload.pest_request_id,
      client_id: insertPayload.client_id,
      has_md_signature: !!insertPayload.managing_director_signature_url,
      status: insertPayload.status
    })

    const { data, error } = await adminClient
      .from("service_certificates")
      .insert(insertPayload)
      .select(CERTIFICATE_SELECT)
      .single()

    if (error) {
      console.error("[Service Certificates] Insert error:", {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
        payload_keys: Object.keys(insertPayload)
      })
      
      // Provide more specific error message if it's a UUID error
      if (error.message?.includes('uuid') || error.message?.includes('UUID')) {
        return NextResponse.json({ 
          error: "Invalid UUID value detected. Please ensure all ID fields are valid.",
          technical_details: error.message,
          payload_info: {
            estimate_id: typeof insertPayload.estimate_id,
            pest_request_id: typeof insertPayload.pest_request_id,
            has_client_id: 'client_id' in insertPayload
          }
        }, { status: 400 })
      }
      
      throw error
    }

    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error("[Service Certificates] POST error", error)
    return NextResponse.json({ 
      error: error.message || "Failed to create certificate",
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 })
  }
}

function buildServiceAgainst(estimate: any, chemicals: any[]): string[] {
  const againstFromChemicals = chemicals
    .map((item) => (item.against || item.application_against || "").trim())
    .filter(Boolean)

  const fromRequest = Array.isArray(estimate?.request_details?.pest_types)
    ? estimate.request_details.pest_types
    : []

  const combined = [...againstFromChemicals, ...fromRequest].map((item) => item.toString().toUpperCase())
  const deduped = Array.from(new Set(combined))

  if (deduped.length === 0) {
    deduped.push("GENERAL PEST MANAGEMENT")
  }

  return deduped
}

function buildChemicalTreatments(rawItems: any[]): any[] {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return []
  }

  return rawItems.map((item) => ({
    name: item.chemical_name || item.name || item.service_name || "Chemical",
    against: item.against || item.application_against || "",
    rate: Number(item.unit_cost || item.unit_price || item.rate || 0),
    unit: item.unit || item.uom || item.unit_of_measure || "Unit",
    quantity: Number(item.quantity || item.qty || 0),
    amount: Number(item.total_cost || item.total_price || item.total || 0),
  }))
}
