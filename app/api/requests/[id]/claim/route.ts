import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

type Params = Promise<{ id: string }>;

const getRoleName = (profile: any): string | undefined => {
  if (!profile) return undefined;
  if (Array.isArray(profile.roles) && profile.roles.length > 0) {
    return profile.roles[0]?.name ?? undefined;
  }
  if (profile.role && typeof profile.role === "object") {
    return profile.role.name ?? undefined;
  }
  if (profile.roles && typeof profile.roles === "object") {
    return profile.roles.name ?? undefined;
  }
  return undefined;
};

export async function POST(request: NextRequest, segmentData: { params: Params }) {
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

    // Get user profile and role
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
  .select("id, full_name, location_id, role:roles(name), roles(name)")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: "User profile not found" },
        { status: 404 }
      );
    }

    const roleName = getRoleName(profile as any);

    // Only regional marketing can claim requests
    if (roleName !== "regional-marketing") {
      return NextResponse.json(
        { error: "Only regional marketing staff can claim requests" },
        { status: 403 }
      );
    }

    // Get request body
    const body = await request.json();
    const { type } = body; // 'pest', 'meeting', or 'card'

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

    // Check current claim status
    const { data: existingRequest, error: fetchError } = await supabase
      .from(tableName)
      .select("id, claimed_by, claimed_at, claim_expires_at, claimed_by_name, location_id, assigned_to")
      .eq("id", params.id)
      .single();

    if (fetchError || !existingRequest) {
      return NextResponse.json(
        { error: "Request not found" },
        { status: 404 }
      );
    }

    // ✅ CRITICAL: Check if request is already assigned - only Marketing Head can reassign
    if (existingRequest.assigned_to) {
      // Check if current user is Marketing Head
      const { data: userRoleData } = await supabase
        .from("user_profiles")
        .select("roles!user_profiles_role_id_fkey!inner(name)")
        .eq("id", user.id)
        .single();
      
      const headRoles = ["marketing-head", "marketing-head-office"];
      const userRole = (userRoleData?.roles as any)?.name || "";
      
      if (!headRoles.includes(userRole)) {
        return NextResponse.json(
          { 
            error: "This request is already assigned to a staff member. Only the Marketing Head can reassign tasks.",
            isAssigned: true,
            assigned_to: existingRequest.assigned_to
          },
          { status: 403 }
        );
      }
    }

    // Check if request is already assigned - only Marketing Head can reassign
    if (existingRequest.assigned_to) {
      // Check if user is Marketing Head
      const { data: isHead } = await supabase
        .from("user_profiles")
        .select("roles!user_profiles_role_id_fkey!inner(name)")
        .eq("id", user.id)
        .single();
      
      const headRoles = ["marketing-head", "marketing-head-office"];
      const userRole = (isHead?.roles as any)?.name || "";
      
      if (!headRoles.includes(userRole)) {
        return NextResponse.json(
          { 
            error: "This request is already assigned. Only the Marketing Head can reassign tasks.",
            isAssigned: true 
          },
          { status: 403 }
        );
      }
    }

    // Check if request is from same location
    if (
      profile.location_id &&
      existingRequest.location_id &&
      existingRequest.location_id !== profile.location_id
    ) {
      return NextResponse.json(
        { error: "Cannot claim requests from other locations" },
        { status: 403 }
      );
    }

    // Check if request has estimate (work has been started) - cannot be claimed/reclaimed
    if (type === "pest") {
      const { data: estimates, error: estError } = await supabase
        .from("estimates_table")
        .select("id")
        .eq("pest_request_id", params.id)
        .limit(1)

      if (!estError && estimates && estimates.length > 0) {
        return NextResponse.json(
          { 
            error: "Cannot claim request - work has already been started (estimate exists)",
            hasEstimate: true 
          },
          { status: 400 }
        );
      }
    }

    // Check if already claimed
    if (existingRequest.claimed_by) {
      // If claimed by current user, just extend the expiration
      if (existingRequest.claimed_by === user.id) {
        const claimExpiresAt = new Date();
        claimExpiresAt.setHours(claimExpiresAt.getHours() + 2);

        const { error: updateError } = await supabase
          .from(tableName)
          .update({
            claim_expires_at: claimExpiresAt.toISOString(),
          })
          .eq("id", params.id);

        if (updateError) {
          console.error("Error extending claim:", updateError);
          return NextResponse.json(
            { error: "Failed to extend claim" },
            { status: 500 }
          );
        }

        return NextResponse.json({
          success: true,
          message: "Claim extended successfully",
          claimed_by: user.id,
          claimed_by_name: profile.full_name,
          claimed_at: existingRequest.claimed_at,
          claim_expires_at: claimExpiresAt.toISOString(),
        });
      }

      // Claimed by someone else and not expired
      if (
        existingRequest.claim_expires_at &&
        new Date(existingRequest.claim_expires_at) > new Date()
      ) {
        return NextResponse.json(
          {
            error: `Request is currently claimed by ${existingRequest.claimed_by_name || "another user"}`,
            claimed_by: existingRequest.claimed_by,
            claimed_by_name: existingRequest.claimed_by_name,
            claimed_at: existingRequest.claimed_at,
            claim_expires_at: existingRequest.claim_expires_at,
          },
          { status: 409 }
        );
      }
    }

    // Claim the request
    const claimedAt = new Date();
    const claimExpiresAt = new Date();
    claimExpiresAt.setHours(claimExpiresAt.getHours() + 2); // 2 hour expiration

    const { error: claimError } = await supabase
      .from(tableName)
      .update({
        claimed_by: user.id,
        claimed_at: claimedAt.toISOString(),
        claim_expires_at: claimExpiresAt.toISOString(),
        claimed_by_name: profile.full_name,
      })
      .eq("id", params.id);

    if (claimError) {
      console.error("Error claiming request:", claimError);
      return NextResponse.json(
        { error: "Failed to claim request" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Request claimed successfully",
      claimed_by: user.id,
      claimed_by_name: profile.full_name,
      claimed_at: claimedAt.toISOString(),
      claim_expires_at: claimExpiresAt.toISOString(),
    });
  } catch (error) {
    console.error("Error in claim route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
