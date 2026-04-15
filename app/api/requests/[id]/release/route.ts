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

    // Check current claim status
    const { data: existingRequest, error: fetchError } = await supabase
      .from(tableName)
      .select("id, claimed_by")
      .eq("id", params.id)
      .single();

    if (fetchError || !existingRequest) {
      return NextResponse.json(
        { error: "Request not found" },
        { status: 404 }
      );
    }

    // Check if has any claim
    if (!existingRequest.claimed_by) {
      return NextResponse.json(
        { error: "Request is not claimed" },
        { status: 400 }
      );
    }

    if (existingRequest.claimed_by !== user.id) {
      // Get user role to check if admin/HOD who can release any claim
      const { data: profile, error: profileError } = await supabase
        .from("user_profiles")
        .select("role:roles(name), roles(name)")
        .eq("id", user.id)
        .single();

      if (profileError || !profile) {
        return NextResponse.json(
          { error: "User profile not found" },
          { status: 404 }
        );
      }

      const roleName = getRoleName(profile as any);

      const canForceRelease = roleName && [
        "admin",
        "director",
        "hod",
        "regional-hod",
        "marketing-head",
        "marketing-head-office"
      ].includes(roleName);

      if (!canForceRelease) {
        return NextResponse.json(
          { error: "Cannot release claim owned by another user" },
          { status: 403 }
        );
      }
    }

    // Check if request has estimate (work has been started)
    if (type === "pest") {
      const { data: estimates, error: estError } = await supabase
        .from("estimates_table")
        .select("id")
        .eq("pest_request_id", params.id)
        .limit(1)

      if (!estError && estimates && estimates.length > 0) {
        return NextResponse.json(
          { 
            error: "Cannot release request - work has already been started (estimate exists)",
            hasEstimate: true 
          },
          { status: 400 }
        );
      }
    }

    // Release the claim
    const { error: releaseError } = await supabase
      .from(tableName)
      .update({
        claimed_by: null,
        claimed_at: null,
        claim_expires_at: null,
        claimed_by_name: null,
      })
      .eq("id", params.id);

    if (releaseError) {
      console.error("Error releasing claim:", releaseError);
      return NextResponse.json(
        { error: "Failed to release claim" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Claim released successfully",
    });
  } catch (error) {
    console.error("Error in release route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
