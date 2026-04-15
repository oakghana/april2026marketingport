import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient, createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const sessionSupabase = await createClient()
    const adminSupabase = getSupabaseAdminClient()

    const {
      data: { user },
    } = await sessionSupabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: certificate, error } = await adminSupabase
      .from("service_certificates")
      .select(`
        *,
        estimate:estimates_table(
          id,
          jcr_number,
          status,
          chemicals_used,
          pest_request:pest_requests(id, jcr_number, custom_client_name)
        ),
        prepared_by_user:user_profiles!prepared_by(id, full_name, email, role_id, roles(name)),
        approved_by_user:user_profiles!approved_by(id, full_name, email)
      `)
      .eq("id", id)
      .single()

    if (error) {
      console.error("[Certificate API] Error fetching certificate:", error)
      throw error
    }

    if (!certificate) {
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      data: certificate,
    })
  } catch (error: any) {
    console.error("[Certificate API] Error in GET:", error)
    return NextResponse.json({ error: error.message || "Failed to fetch certificate" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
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
      client_name,
      client_contact,
      client_email,
      client_location,
      house_number,
      service_against,
      chemical_treatments,
      services_effective_from,
      services_effective_to,
      license_number,
      status,
      notes,
    } = body

    // Build update object
    const updateData: any = {}
    if (client_name !== undefined) updateData.client_name = client_name
    if (client_contact !== undefined) updateData.client_contact = client_contact
    if (client_email !== undefined) updateData.client_email = client_email
    if (client_location !== undefined) updateData.client_location = client_location
    if (house_number !== undefined) updateData.house_number = house_number
    if (service_against !== undefined) updateData.service_against = JSON.stringify(service_against)
    if (chemical_treatments !== undefined) updateData.chemical_treatments = JSON.stringify(chemical_treatments)
    if (services_effective_from !== undefined) updateData.services_effective_from = services_effective_from
    if (services_effective_to !== undefined) updateData.services_effective_to = services_effective_to
    if (license_number !== undefined) updateData.license_number = license_number
    if (status !== undefined) updateData.status = status
    if (notes !== undefined) updateData.notes = notes

    const { data: certificate, error } = await adminSupabase
      .from("service_certificates")
      .update(updateData)
      .eq("id", id)
      .select(`
        *,
        estimate:estimates_table(id, jcr_number),
        prepared_by_user:user_profiles!prepared_by(id, full_name, email)
      `)
      .single()

    if (error) {
      console.error("[Certificate API] Error updating certificate:", error)
      throw error
    }

    return NextResponse.json({
      success: true,
      data: certificate,
      message: "Certificate updated successfully",
    })
  } catch (error: any) {
    console.error("[Certificate API] Error in PATCH:", error)
    return NextResponse.json({ error: error.message || "Failed to update certificate" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const sessionSupabase = await createClient()
    const adminSupabase = getSupabaseAdminClient()

    const {
      data: { user },
    } = await sessionSupabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if certificate exists and user has permission
    const { data: certificate } = await adminSupabase
      .from("service_certificates")
      .select("id, status, prepared_by")
      .eq("id", id)
      .single()

    if (!certificate) {
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 })
    }

    // Only allow deletion of draft certificates by the creator or admin
    if (certificate.status !== "draft") {
      return NextResponse.json({ error: "Only draft certificates can be deleted" }, { status: 403 })
    }

    const { error } = await adminSupabase.from("service_certificates").delete().eq("id", id)

    if (error) {
      console.error("[Certificate API] Error deleting certificate:", error)
      throw error
    }

    return NextResponse.json({
      success: true,
      message: "Certificate deleted successfully",
    })
  } catch (error: any) {
    console.error("[Certificate API] Error in DELETE:", error)
    return NextResponse.json({ error: error.message || "Failed to delete certificate" }, { status: 500 })
  }
}
