import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const supabase = getSupabaseAdminClient()
    const approvalRequests: any[] = []

    // Fetch pest requests with HOD approval
    const { data: pestRequests } = await supabase
      .from("pest_requests")
      .select(`
        id,
        request_number,
        description,
        status,
        hod_approved,
        hod_approval_date,
        hod_name,
        created_at,
        requested_by,
        requester:user_profiles!pest_requests_requested_by_fkey(full_name),
        department:departments(name),
        location:locations(name)
      `)
      .eq("hod_approved", true)
      .in("status", ["hod-approved", "pending"])
      .order("hod_approval_date", { ascending: false })

    if (pestRequests) {
      approvalRequests.push(
        ...pestRequests.map((req) => ({
          id: req.id,
          request_number: req.request_number,
          type: "pest",
          title: `Pest Control Request`,
          description: req.description,
          requested_by: req.requested_by,
          requester_name: (req.requester as any)?.full_name,
          department: (req.department as any)?.name,
          location: (req.location as any)?.name,
          status: req.status,
          hod_approved: req.hod_approved,
          hod_approval_date: req.hod_approval_date,
          hod_name: req.hod_name,
          created_at: req.created_at,
        }))
      )
    }

    // Fetch meeting requests with HOD approval
    const { data: meetingRequests } = await supabase
      .from("meeting_requests")
      .select(`
        id,
        request_number,
        title,
        description,
        status,
        hod_approved,
        hod_approval_date,
        hod_name,
        created_at,
        requested_by,
        requester:user_profiles!meeting_requests_requested_by_fkey(full_name),
        department:departments(name)
      `)
      .eq("hod_approved", true)
      .in("status", ["hod-approved", "pending"])
      .order("hod_approval_date", { ascending: false })

    if (meetingRequests) {
      approvalRequests.push(
        ...meetingRequests.map((req) => ({
          id: req.id,
          request_number: req.request_number,
          type: "meeting",
          title: req.title || "Meeting Request",
          description: req.description,
          requested_by: req.requested_by,
          requester_name: (req.requester as any)?.full_name,
          department: (req.department as any)?.name,
          location: null,
          status: req.status,
          hod_approved: req.hod_approved,
          hod_approval_date: req.hod_approval_date,
          hod_name: req.hod_name,
          created_at: req.created_at,
        }))
      )
    }

    // Fetch card requests with HOD approval
    const { data: cardRequests } = await supabase
      .from("card_requests")
      .select(`
        id,
        request_number,
        remarks,
        status,
        hod_approved,
        hod_approval_date,
        hod_name,
        created_at,
        requested_by,
        requester:user_profiles!card_requests_requested_by_fkey(full_name),
        department:departments(name),
        location:locations(name)
      `)
      .eq("hod_approved", true)
      .in("status", ["hod-approved", "pending"])
      .order("hod_approval_date", { ascending: false })

    if (cardRequests) {
      approvalRequests.push(
        ...cardRequests.map((req) => ({
          id: req.id,
          request_number: req.request_number,
          type: "card",
          title: "Business Card Request",
          description: req.remarks,
          requested_by: req.requested_by,
          requester_name: (req.requester as any)?.full_name,
          department: (req.department as any)?.name,
          location: (req.location as any)?.name,
          status: req.status,
          hod_approved: req.hod_approved,
          hod_approval_date: req.hod_approval_date,
          hod_name: req.hod_name,
          created_at: req.created_at,
        }))
      )
    }

    // Fetch non-staff requests (automatically considered as needing marketing approval)
    const { data: nonStaffPestRequests } = await supabase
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

    if (nonStaffPestRequests) {
      approvalRequests.push(
        ...nonStaffPestRequests.map((req) => ({
          id: req.id,
          request_number: req.request_number,
          type: "pest",
          title: "Pest Control Request (Non-Staff)",
          description: req.description,
          requested_by: req.requester_email,
          requester_name: req.requester_email,
          department: "External",
          location: req.custom_location_name,
          status: req.status,
          hod_approved: false,
          hod_approval_date: null,
          hod_name: "N/A (Non-Staff)",
          created_at: req.created_at,
        }))
      )
    }

    // Sort all requests by most recent HOD approval or creation date
    approvalRequests.sort((a, b) => {
      const dateA = a.hod_approval_date || a.created_at
      const dateB = b.hod_approval_date || b.created_at
      return new Date(dateB).getTime() - new Date(dateA).getTime()
    })

    return NextResponse.json({ success: true, data: approvalRequests })
  } catch (error: any) {
    console.error("Error fetching approval queue:", error)
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch approval queue" },
      { status: 500 }
    )
  }
}
