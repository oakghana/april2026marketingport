import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

// GET single meeting request
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    console.log("[Marketing Meetings API] GET request for ID:", id)
    const supabase = getSupabaseAdminClient()

    // Fetch meeting with basic user profile (rank is VARCHAR, not FK)
    const { data, error } = await supabase
      .from("meeting_requests")
      .select(`
        *,
        requester:user_profiles!meeting_requests_requested_by_fkey(
          full_name,
          email,
          staff_number,
          rank,
          department_id
        ),
        department_data:departments(
          id,
          name
        )
      `)
      .eq("id", id)
      .single()

    if (error) {
      console.error("[Marketing Meetings API] Error fetching meeting:", error)
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      )
    }

    if (!data) {
      return NextResponse.json(
        { success: false, error: "Meeting not found" },
        { status: 404 }
      )
    }

    // No need to fetch rank separately - it's already a VARCHAR column in user_profiles

    console.log("[Marketing Meetings API] Found meeting:", data.title)
    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error("[Marketing Meetings API] Error:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}

// PATCH (update) meeting request
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const supabase = getSupabaseAdminClient()

    // Remove fields that shouldn't be updated directly
    const { 
      requester, 
      location_data, 
      meeting_type_data,
      created_at,
      ...updateData 
    } = body

    // Ensure updated_at is set
    updateData.updated_at = new Date().toISOString()

    console.log("[Marketing Meetings API] Updating meeting:", id, updateData)

    const { data, error } = await supabase
      .from("meeting_requests")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("[Marketing Meetings API] Error updating meeting:", error)
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error("[Marketing Meetings API] Error:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}

// DELETE meeting request (optional)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    console.log("[Marketing Meetings API] DELETE request for ID:", id)
    const supabase = getSupabaseAdminClient()

    const { error } = await supabase
      .from("meeting_requests")
      .delete()
      .eq("id", id)

    if (error) {
      console.error("[Marketing Meetings API] Error deleting meeting:", error)
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[Marketing Meetings API] Error:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}
