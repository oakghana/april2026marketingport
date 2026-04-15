import { NextRequest, NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"
import { assignForExecution, completeHodApproval, logAudit, markCompleted, rejectAtHod, RequestType, tableForRequestType } from "@/lib/workflow"

type Action = "approve" | "reject" | "assign" | "complete"

async function handle(req: NextRequest) {
  try {
    const sessionSupabase = await createClient()
    const {
      data: { user },
    } = await sessionSupabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const supabase = getSupabaseAdminClient()
    const body = await req.json()
    const action = (body.action || "") as Action
    const requestType = body.request_type as RequestType
    const requestId = body.request_id as string
    const comments = (body.comments as string) || undefined

    if (!requestType || !requestId || !action) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 })
    }

    // Fetch actor role
    const { data: actorProfile } = await supabase
      .from("user_profiles")
      .select("id, roles!user_profiles_role_id_fkey!inner(name)")
      .eq("id", user.id)
      .maybeSingle()
    const roleName = (actorProfile?.roles as any)?.name || ""

    const table = tableForRequestType(requestType)

    if (action === "approve") {
      // Only HOD can approve at level 1
      if (roleName !== "hod") {
        return NextResponse.json({ error: "Forbidden: Only HOD can approve" }, { status: 403 })
      }
      await completeHodApproval({ requestType, requestId, hodId: user.id, comments })
      await logAudit("approved_by_hod", table, requestId, user.id, { comments })
      return NextResponse.json({ success: true })
    }

    if (action === "reject") {
      if (roleName !== "hod") {
        return NextResponse.json({ error: "Forbidden: Only HOD can reject" }, { status: 403 })
      }
      await rejectAtHod({ requestType, requestId, hodId: user.id, comments })
      await logAudit("rejected_by_hod", table, requestId, user.id, { comments })
      return NextResponse.json({ success: true })
    }

    if (action === "assign") {
      // Marketing head/regional assigns to team member
      if (![("marketing-head"), ("marketing-head-office"), ("marketing-regional")].includes(roleName)) {
        return NextResponse.json({ error: "Forbidden: Only Marketing heads can assign" }, { status: 403 })
      }
      const assigneeId = body.assigned_to as string
      if (!assigneeId) return NextResponse.json({ error: "Missing assigned_to" }, { status: 400 })
      await assignForExecution({ requestType, requestId, assigneeId, actorId: user.id })
      return NextResponse.json({ success: true })
    }

    if (action === "complete") {
      // Allow assignee or marketing roles to mark completed
      await markCompleted({ requestType, requestId, actorId: user.id })
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 })
  } catch (err: any) {
    console.error("[Approvals API] Error:", err)
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) { return handle(req) }
export async function PATCH(req: NextRequest) { return handle(req) }
