import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = getSupabaseAdminClient()
    const { id: estimateId } = await params

    // Fetch estimate with related data
    const { data: estimate, error: estimateError } = await supabase
      .from("estimates_table")
      .select(`
        *,
        pest_requests (
          id,
          client_id,
          location,
          property_type,
          service_frequency,
          pest_types,
          treatment_areas,
          special_requirements,
          requested_by,
          is_from_non_staff
        )
      `)
      .eq("id", estimateId)
      .single()

    if (estimateError) {
      throw new Error(estimateError.message)
    }

    if (!estimate) {
      return NextResponse.json({ success: false, error: "Estimate not found" }, { status: 404 })
    }
    
    // Fetch prepared_by user profile separately
    let preparedByProfile = null
    if (estimate.prepared_by) {
      const { data: profile } = await supabase
        .from("user_profiles")
        .select("id, full_name, location_id")
        .eq("id", estimate.prepared_by)
        .single()
      
      preparedByProfile = profile
    }

    // Fetch estimate items
    const { data: items, error: itemsError } = await supabase
      .from("estimate_items")
      .select("*")
      .eq("estimate_id", estimateId)
      .order("created_at")

    if (itemsError) {
      throw new Error(itemsError.message)
    }

    // Fetch approval information if approved
    let approvedBy = null
    if (estimate.status === "approved" && estimate.approved_by) {
      const { data: approver, error: approverError } = await supabase
        .from("user_profiles")
        .select("id, full_name, role")
        .eq("id", estimate.approved_by)
        .single()

      if (approver && !approverError) {
        approvedBy = {
          name: approver.full_name,
          role: approver.role,
          date: estimate.approved_date || estimate.updated_at,
        }
      }
    }

    // Check if invoice has been generated
    const { data: invoice, error: invoiceError } = await supabase
      .from("invoices")
      .select("id, invoice_number, created_at")
      .eq("estimate_id", estimateId)
      .single()

    const invoiceGenerated = !!invoice && !invoiceError

    // Fetch client data if client_id exists
    let clientData = null
    if (estimate.client_id) {
      const { data: client } = await supabase
        .from("clients")
        .select("name, email, phone, contact_person")
        .eq("id", estimate.client_id)
        .single()
      
      clientData = client
    }

    // Fetch requester data for staff requests
    let requesterData = null
    if (estimate.pest_requests?.requested_by) {
      const { data: requester } = await supabase
        .from("user_profiles")
        .select("full_name, email")
        .eq("id", estimate.pest_requests.requested_by)
        .single()
      
      requesterData = requester
    }

    // Determine display names
    let displayClientName = "Unknown Client"
    let displayClientEmail = ""
    let displayClientPhone = ""

    if (clientData) {
      displayClientName = clientData.name
      displayClientEmail = clientData.email || ""
      displayClientPhone = clientData.phone || ""
    } else if (requesterData && !estimate.pest_requests?.is_from_non_staff) {
      displayClientName = `${requesterData.full_name} (Staff Request)`
      displayClientEmail = requesterData.email || ""
    }

    // Format the response data
    const responseData = {
      id: estimate.id,
      jcr_number: estimate.jcr_number || "",
      status: estimate.status,
      client_name: displayClientName,
      client_email: displayClientEmail,
      client_phone: displayClientPhone,
      location: estimate.pest_requests?.location || "",
      created_date: estimate.created_at,
      approved_date: estimate.approved_date,
      total_amount: Number.parseFloat(estimate.total_amount || "0"),
      discount_percentage: Number.parseFloat(estimate.discount_percentage || "0"),
      commission_percentage: Number.parseFloat(estimate.commission_percentage || "0"),
      final_amount: Number.parseFloat(estimate.total_amount || "0"),
      notes: estimate.notes,
      items:
        items?.map((item) => ({
          id: item.id,
          name: item.item_name,
          type: item.item_type,
          unit: item.unit,
          quantity: Number.parseFloat(item.quantity),
          unit_price: Number.parseFloat(item.unit_price),
          total_price: Number.parseFloat(item.total_price),
          notes: item.notes,
        })) || [],
      request_details: {
        property_type: estimate.pest_requests?.property_type || "",
        service_frequency: estimate.pest_requests?.service_frequency || "",
        pest_types: estimate.pest_requests?.pest_types || [],
        treatment_areas: estimate.pest_requests?.treatment_areas || [],
        special_requirements: estimate.pest_requests?.special_requirements,
      },
      created_by: {
        name: preparedByProfile?.full_name || "Unknown",
        role: "Marketing",
        location: preparedByProfile?.location_id || "Unknown",
      },
      approved_by: approvedBy,
      invoice_generated: invoiceGenerated,
      invoice_id: invoice?.invoice_number,
      invoice_date: invoice?.created_at,
    }

    return NextResponse.json({
      success: true,
      data: responseData,
    })
  } catch (error: any) {
    console.error("Error fetching estimate:", error)
    return NextResponse.json({ success: false, error: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = getSupabaseAdminClient()
    const { id: estimateId } = await params

    // Check if estimate exists and is not approved
    const { data: estimate, error: fetchError } = await supabase
      .from("estimates_table")
      .select("status")
      .eq("id", estimateId)
      .single()

    if (fetchError) {
      throw new Error(fetchError.message)
    }

    if (!estimate) {
      return NextResponse.json({ success: false, error: "Estimate not found" }, { status: 404 })
    }

    if (estimate.status === "approved") {
      return NextResponse.json({ success: false, error: "Cannot delete approved estimates" }, { status: 400 })
    }

    // Check if invoice exists for this estimate
    const { data: invoice, error: invoiceCheckError } = await supabase
      .from("invoices")
      .select("id")
      .eq("estimate_id", estimateId)
      .single()

    if (invoice && !invoiceCheckError) {
      return NextResponse.json(
        { success: false, error: "Cannot delete estimate - invoice has been generated" },
        { status: 400 },
      )
    }

    // Delete estimate items first (due to foreign key constraint)
    const { error: itemsDeleteError } = await supabase.from("estimate_items").delete().eq("estimate_id", estimateId)

    if (itemsDeleteError) {
      throw new Error(itemsDeleteError.message)
    }

    // Delete the estimate
    const { error: estimateDeleteError } = await supabase.from("estimates_table").delete().eq("id", estimateId)

    if (estimateDeleteError) {
      throw new Error(estimateDeleteError.message)
    }

    return NextResponse.json({
      success: true,
      message: "Estimate deleted successfully",
    })
  } catch (error: any) {
    console.error("Error deleting estimate:", error)
    return NextResponse.json({ success: false, error: error.message || "Internal server error" }, { status: 500 })
  }
}
