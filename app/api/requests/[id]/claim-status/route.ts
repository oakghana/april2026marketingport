import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

type Params = Promise<{ id: string }>;

export async function GET(request: NextRequest, segmentData: { params: Params }) {
  const params = await segmentData.params;
  const supabase = await createClient();

  try {
    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    // Get request type from query params
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type"); // 'pest', 'meeting', or 'card'

    if (!type || !["pest", "meeting", "card"].includes(type)) {
      return NextResponse.json(
        { error: "Invalid request type. Must be 'pest', 'meeting', or 'card'" },
        { status: 400 }
      );
    }

    // Determine table name
    const tableName = `${type}_requests`;

    // First, release any expired claims
    await supabase.rpc("release_expired_claims");

    // Get claim status
    const { data: request_, error: fetchError } = await supabase
      .from(tableName)
      .select("id, claimed_by, claimed_at, claim_expires_at, claimed_by_name")
      .eq("id", params.id)
      .single();

    if (fetchError || !request_) {
      return NextResponse.json(
        { error: "Request not found" },
        { status: 404 }
      );
    }

    // Check if claimed
    if (!request_.claimed_by || !request_.claim_expires_at) {
      return NextResponse.json({
        is_claimed: false,
        can_edit: true,
        message: "Request is available to claim",
      });
    }

    // Check if expired
    const claimExpired = new Date(request_.claim_expires_at) <= new Date();
    if (claimExpired) {
      return NextResponse.json({
        is_claimed: false,
        can_edit: true,
        message: "Previous claim has expired",
      });
    }

    // Check if claimed by current user
    const isClaimedByCurrentUser = request_.claimed_by === user.id;

    if (isClaimedByCurrentUser) {
      // Calculate time remaining
      const expiresAt = new Date(request_.claim_expires_at);
      const now = new Date();
      const minutesRemaining = Math.floor((expiresAt.getTime() - now.getTime()) / 60000);

      return NextResponse.json({
        is_claimed: true,
        claimed_by_current_user: true,
        can_edit: true,
        claimed_by: request_.claimed_by,
        claimed_by_name: request_.claimed_by_name,
        claimed_at: request_.claimed_at,
        claim_expires_at: request_.claim_expires_at,
        minutes_remaining: minutesRemaining,
        message: `You have claimed this request. ${minutesRemaining} minutes remaining.`,
      });
    }

    // Claimed by someone else
    const expiresAt = new Date(request_.claim_expires_at);
    const now = new Date();
    const minutesRemaining = Math.floor((expiresAt.getTime() - now.getTime()) / 60000);

    return NextResponse.json({
      is_claimed: true,
      claimed_by_current_user: false,
      can_edit: false,
      claimed_by: request_.claimed_by,
      claimed_by_name: request_.claimed_by_name,
      claimed_at: request_.claimed_at,
      claim_expires_at: request_.claim_expires_at,
      minutes_remaining: minutesRemaining,
      message: `This request is currently being worked on by ${request_.claimed_by_name || "another user"}.`,
    });
  } catch (error) {
    console.error("Error in claim-status route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
