import { createClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await createClient()

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Fetch certificate with estimate details
    const { data: certificate, error } = await supabase
      .from("certificates")
      .select(`
        *,
        estimate:estimates_table(estimate_number, total_amount)
      `)
      .eq("id", id)
      .single()

    if (error || !certificate) {
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 })
    }

    return NextResponse.json(certificate)
  } catch (error) {
    console.error("Error fetching certificate:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await createClient()

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Verify user role
    const { data: profile } = await supabase
      .from("user_profiles")
      .select("role_id, roles!inner(name)")
      .eq("id", user.id)
      .single()

    const roleName = (profile as any)?.roles?.name
    if (!["marketing-head-office", "marketing-head", "admin"].includes(roleName)) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 })
    }

    // Check if certificate exists and is editable
    const { data: existingCert } = await supabase.from("certificates").select("status").eq("id", id).single()

    if (!existingCert) {
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 })
    }

    if (existingCert.status !== "draft" && !["admin"].includes(roleName)) {
      return NextResponse.json({ error: "Only draft certificates can be edited" }, { status: 403 })
    }

    // Get update data
    const updateData = await request.json()

    // Update certificate
    const { data: updatedCert, error: updateError } = await supabase
      .from("certificates")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (updateError) {
      console.error("Update error:", updateError)
      return NextResponse.json({ error: "Failed to update certificate" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      certificate: updatedCert,
      message: "Certificate updated successfully",
    })
  } catch (error) {
    console.error("Error updating certificate:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await createClient()

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Verify admin role
    const { data: profile } = await supabase
      .from("user_profiles")
      .select("role_id, roles!inner(name)")
      .eq("id", user.id)
      .single()

    const roleName = (profile as any)?.roles?.name
    if (roleName !== "admin") {
      return NextResponse.json({ error: "Only admins can delete certificates" }, { status: 403 })
    }

    // Delete certificate
    const { error: deleteError } = await supabase.from("certificates").delete().eq("id", id)

    if (deleteError) {
      console.error("Delete error:", deleteError)
      return NextResponse.json({ error: "Failed to delete certificate" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "Certificate deleted successfully",
    })
  } catch (error) {
    console.error("Error deleting certificate:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
