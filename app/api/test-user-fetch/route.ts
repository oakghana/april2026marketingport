import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

/**
 * DIAGNOSTIC ENDPOINT - Test if foreign key disambiguation works
 * Access at: /api/test-user-fetch?id=USER_ID
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("id")

    if (!userId) {
      return NextResponse.json(
        { error: "Missing user ID parameter. Use: /api/test-user-fetch?id=USER_ID" },
        { status: 400 }
      )
    }

    const supabase = getSupabaseAdminClient()

    console.log("🧪 [TEST] Testing user fetch with foreign key disambiguation...")
    console.log("🧪 [TEST] User ID:", userId)

    // Test 1: Fetch WITH disambiguation (SHOULD WORK)
    console.log("🧪 [TEST] Test 1: WITH !department_id and !location_id")
    const { data: userWithFix, error: errorWithFix } = await supabase
      .from("user_profiles")
      .select(`
        *,
        role:roles(*),
        department:departments!department_id(*),
        location:locations!location_id(*)
      `)
      .eq("id", userId)
      .single()

    console.log("🧪 [TEST] Result:", {
      success: !errorWithFix,
      error: errorWithFix?.message,
      hasData: !!userWithFix
    })

    if (errorWithFix) {
      return NextResponse.json({
        test: "WITH foreign key disambiguation",
        status: "FAILED ❌",
        error: {
          code: errorWithFix.code,
          message: errorWithFix.message,
          details: errorWithFix.details,
          hint: errorWithFix.hint
        },
        suggestion: "The foreign key disambiguation is not working. Check if HOD linkage system created multiple relationships."
      }, { status: 500 })
    }

    return NextResponse.json({
      test: "WITH foreign key disambiguation",
      status: "SUCCESS ✅",
      user: {
        id: userWithFix.id,
        email: userWithFix.email,
        full_name: userWithFix.full_name,
        department: userWithFix.department?.name || "None",
        location: userWithFix.location?.name || "None",
        role: userWithFix.role?.name || "None"
      },
      query: `
        department:departments!department_id(*)
        location:locations!location_id(*)
      `,
      message: "Foreign key disambiguation is working correctly! ✅"
    })

  } catch (error: any) {
    console.error("🧪 [TEST] Unexpected error:", error)
    return NextResponse.json({
      test: "FAILED",
      error: error.message,
      stack: error.stack
    }, { status: 500 })
  }
}
