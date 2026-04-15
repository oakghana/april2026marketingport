import { type NextRequest, NextResponse } from "next/server"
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

const WRITE_ROLES = new Set([
  "admin",
  "director",
  "marketing-head",
  "marketing-head-office",
  "marketing-staff",
  "marketing-staff-ho",
])

const CERTIFICATE_SELECT = `
  *,
  estimate:estimates_table!service_certificates_estimate_id_fkey(
    id,
    estimate_number,
    jcr_number,
    total_amount,
    location_id
  ),
  prepared_by_profile:user_profiles!service_certificates_prepared_by_fkey(id, full_name, email),
  approved_by_profile:user_profiles!service_certificates_approved_by_fkey(id, full_name, email)
`

async function getAuthContext() {
  const sessionClient = await createClient()
  const adminClient = getSupabaseAdminClient()

  const {
    data: { user },
  } = await sessionClient.auth.getUser()

  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) }
  }

  const { data: profile, error: profileError } = await adminClient
    .from("user_profiles")
    .select("id, roles(name)")
    .eq("id", user.id)
    .single()

  if (profileError || !profile) {
    console.error("[Service Certificates] Unable to load user profile", profileError)
    return { error: NextResponse.json({ error: "Unable to load user profile" }, { status: 500 }) }
  }

  const normalizedRole = normalizeRoleName((profile.roles as any)?.name || "")
  return { user, adminClient, normalizedRole }
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthContext()
  if ("error" in auth) return auth.error

  const { user, adminClient, normalizedRole } = auth

  if (!ALLOWED_ROLES.has(normalizedRole)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params

  const { data, error } = await adminClient
    .from("service_certificates")
    .select(CERTIFICATE_SELECT)
    .eq("id", id)
    .single()

  if (error) {
    console.error("[Service Certificates] GET single error", error)
    return NextResponse.json({ error: "Certificate not found" }, { status: 404 })
  }

  return NextResponse.json({ success: true, data })
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthContext()
  if ("error" in auth) return auth.error

  const { user, adminClient, normalizedRole } = auth

  if (!WRITE_ROLES.has(normalizedRole)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const body = await request.json()

  const updatePayload: Record<string, any> = {
    updated_at: new Date().toISOString(),
  }

  if (body.status) {
    updatePayload.status = body.status
    if (body.status === "approved") {
      updatePayload.approved_by = user.id
    }
  }

  if (body.notes !== undefined) {
    updatePayload.notes = body.notes
  }

  if (body.clientContact !== undefined) updatePayload.client_contact = body.clientContact
  if (body.clientEmail !== undefined) updatePayload.client_email = body.clientEmail
  if (body.clientLocation !== undefined) updatePayload.client_location = body.clientLocation
  if (body.houseNumber !== undefined) updatePayload.house_number = body.houseNumber
  if (Array.isArray(body.serviceAgainst)) updatePayload.service_against = body.serviceAgainst
  if (Array.isArray(body.chemicalTreatments)) updatePayload.chemical_treatments = body.chemicalTreatments
  if (body.licenseNumber) updatePayload.license_number = body.licenseNumber

  if (body.servicesEffectiveFrom) {
    updatePayload.services_effective_from = new Date(body.servicesEffectiveFrom).toISOString().slice(0, 10)
  }

  if (body.servicesEffectiveTo) {
    updatePayload.services_effective_to = new Date(body.servicesEffectiveTo).toISOString().slice(0, 10)
  }

  const { data, error } = await adminClient
    .from("service_certificates")
    .update(updatePayload)
    .eq("id", id)
    .select(CERTIFICATE_SELECT)
    .single()

  if (error) {
    console.error("[Service Certificates] PATCH error", error)
    return NextResponse.json({ error: error.message || "Failed to update certificate" }, { status: 500 })
  }

  return NextResponse.json({ success: true, data })
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthContext()
  if ("error" in auth) return auth.error

  const { user, adminClient, normalizedRole } = auth

  if (!WRITE_ROLES.has(normalizedRole)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const body = await request.json()

  // Full regeneration - update all provided fields
  const updatePayload: Record<string, any> = {
    updated_at: new Date().toISOString(),
  }

  // Core certificate data
  if (body.clientContact !== undefined) updatePayload.client_contact = body.clientContact
  if (body.clientEmail !== undefined) updatePayload.client_email = body.clientEmail
  if (body.clientLocation !== undefined) updatePayload.client_location = body.clientLocation
  if (body.houseNumber !== undefined) updatePayload.house_number = body.houseNumber
  if (body.notes !== undefined) updatePayload.notes = body.notes
  if (body.status) updatePayload.status = body.status

  // Service details
  if (Array.isArray(body.serviceAgainst)) updatePayload.service_against = body.serviceAgainst
  if (Array.isArray(body.chemicalTreatments)) updatePayload.chemical_treatments = body.chemicalTreatments
  if (body.licenseNumber) updatePayload.license_number = body.licenseNumber

  // Dates
  if (body.servicesEffectiveFrom) {
    updatePayload.services_effective_from = new Date(body.servicesEffectiveFrom).toISOString().slice(0, 10)
  }
  if (body.servicesEffectiveTo) {
    updatePayload.services_effective_to = new Date(body.servicesEffectiveTo).toISOString().slice(0, 10)
  }

  // MD Signature
  if (body.mdSignatureUrl !== undefined) {
    // Update metadata with signature URL
    const { data: current } = await adminClient.from("service_certificates").select("metadata").eq("id", id).single()

    const currentMetadata = current?.metadata || {}
    updatePayload.metadata = {
      ...currentMetadata,
      managing_director_signature_url: body.mdSignatureUrl,
    }
  }

  const { data, error } = await adminClient
    .from("service_certificates")
    .update(updatePayload)
    .eq("id", id)
    .select(CERTIFICATE_SELECT)
    .single()

  if (error) {
    console.error("[Service Certificates] PUT error", error)
    return NextResponse.json({ error: error.message || "Failed to regenerate certificate" }, { status: 500 })
  }

  return NextResponse.json({ success: true, data })
}
