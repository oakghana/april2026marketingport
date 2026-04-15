import { NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const revalidate = 0

// Simple in-memory cache for profiles (5 minute TTL)
const profileCache = new Map<string, { data: any; timestamp: number }>()
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes

export async function GET() {
  const startTime = Date.now()

  try {
    // Validate environment variables first
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      console.error("[v0] Missing Supabase environment variables")
      return NextResponse.json(
        { error: "Server configuration error", details: "Missing Supabase configuration" },
        { status: 500 }
      )
    }

    const cookieStore = await cookies()

    const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Request timeout")), 10000))

    const profilePromise = (async () => {
      // Create a Supabase client with the user's session
      let supabase
      try {
        supabase = createServerClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          {
            cookies: {
              getAll() {
                return cookieStore.getAll()
              },
              setAll(cookiesToSet) {
                try {
                  cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
                } catch {
                  // The `setAll` method was called from a Server Component.
                  // This can be ignored if you have middleware refreshing
                  // user sessions.
                }
              },
            },
          },
        )
      } catch (clientError) {
        console.error("[v0] Failed to create Supabase client:", clientError)
        return NextResponse.json(
          { error: "Failed to initialize database connection", details: clientError instanceof Error ? clientError.message : "Unknown error" },
          { status: 500 }
        )
      }

      // Get the authenticated user with error handling for network issues
      let authUser, authError
      try {
        const authResult = await supabase.auth.getUser()
        authUser = authResult.data?.user
        authError = authResult.error
      } catch (fetchError) {
        console.error("[v0] Network error fetching auth user:", fetchError)
        return NextResponse.json(
          { error: "Network error", details: fetchError instanceof Error ? fetchError.message : "Failed to connect to authentication service" },
          { status: 503 }
        )
      }

      if (authError || !authUser) {
        console.error("[v0] Auth error:", authError?.message)
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }

      // Check cache first
      const cached = profileCache.get(authUser.id)
      if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        console.log(`[v0] Profile cache hit for user: ${authUser.id} (${Date.now() - startTime}ms)`)
        return NextResponse.json(cached.data)
      }

      // Validate service role key for admin client
      if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
        console.error("[v0] Missing SUPABASE_SERVICE_ROLE_KEY environment variable")
        return NextResponse.json(
          { error: "Server configuration error", details: "Missing service role key" },
          { status: 500 }
        )
      }

      let adminClient
      try {
        adminClient = getSupabaseAdminClient()
      } catch (adminError) {
        console.error("[v0] Failed to create admin client:", adminError)
        return NextResponse.json(
          { error: "Database connection error", details: adminError instanceof Error ? adminError.message : "Unknown error" },
          { status: 500 }
        )
      }

      let profile, profileError
      try {
        const result = await adminClient
          .from("user_profiles")
          .select(
            `
            id,
            email,
            full_name,
            phone,
            staff_number,
            role_id,
            department_id,
            location_id,
            rank,
            user_type,
            is_active,
            role:roles(id, name, display_name),
            department:departments!department_id(id, name),
            location:locations!location_id(id, name, type)
          `,
          )
          .eq("id", authUser.id)
          .limit(1)
          .maybeSingle()
        
        profile = result.data
        profileError = result.error
      } catch (fetchError) {
        console.error("[v0] Network error fetching profile:", fetchError)
        return NextResponse.json(
          { error: "Network error", details: fetchError instanceof Error ? fetchError.message : "Failed to fetch profile data" },
          { status: 503 }
        )
      }

      if (profileError) {
        console.error("[v0] Error fetching profile:", {
          message: profileError.message,
          details: profileError.details,
          hint: profileError.hint,
          code: profileError.code,
          user_id: authUser.id,
        })
        return NextResponse.json(
          {
            error: "Failed to fetch profile",
            details: profileError.message,
            code: profileError.code,
          },
          { status: 500 },
        )
      }

      if (!profile) {
        console.error("[v0] Profile not found for user:", authUser.id)

        // Check if user exists in database at all
        const { data: basicProfile } = await adminClient
          .from("user_profiles")
          .select("id, email, full_name")
          .eq("id", authUser.id)
          .maybeSingle()

        if (basicProfile) {
          console.error(
            "[v0] Profile exists but JOIN query failed. Likely missing related data (role/department/location)",
          )
          return NextResponse.json(
            {
              error: "Profile data incomplete",
              details: "Missing role, department, or location data. Please contact administrator.",
              user_id: authUser.id,
            },
            { status: 500 },
          )
        }

        return NextResponse.json({ error: "Profile not found" }, { status: 404 })
      }

      // Prepare the response data
      const role = Array.isArray(profile.role) ? profile.role[0] : profile.role
      const department = Array.isArray(profile.department) ? profile.department[0] : profile.department
      const location = Array.isArray(profile.location) ? profile.location[0] : profile.location

      // Log warnings if any related data is missing
      if (!role) {
        console.warn(`[v0] User ${authUser.id} has no role data. role_id: ${profile.role_id}`)
      }
      if (profile.department_id && !department) {
        console.warn(`[v0] User ${authUser.id} has invalid department_id: ${profile.department_id}`)
      }
      if (!location) {
        console.warn(`[v0] User ${authUser.id} has invalid location_id: ${profile.location_id}`)
      }

      const responseData = {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        phone: profile.phone,
        staff_number: profile.staff_number,
        role_id: profile.role_id,
        role_name: role?.name || "unknown",
        role_display_name: role?.display_name || "Unknown Role",
        department_id: profile.department_id,
        department_name: department?.name || null,
        location_id: profile.location_id,
        location_name: location?.name || "Unknown Location",
        location_type: location?.type || null,
        rank: profile.rank,
        user_type: profile.user_type,
        is_active: profile.is_active,
      }

      // Cache the profile
      profileCache.set(authUser.id, {
        data: responseData,
        timestamp: Date.now(),
      })

      // Clean up old cache entries (keep cache size manageable)
      if (profileCache.size > 1000) {
        const now = Date.now()
        for (const [key, value] of profileCache.entries()) {
          if (now - value.timestamp > CACHE_TTL) {
            profileCache.delete(key)
          }
        }
      }

      const duration = Date.now() - startTime
      console.log(`[v0] Profile fetched from DB for user: ${authUser.id} (${duration}ms)`)

      return NextResponse.json(responseData)
    })()

    return (await Promise.race([profilePromise, timeoutPromise])) as Response
  } catch (error) {
    const duration = Date.now() - startTime
    console.error(`[v0] Unexpected error in profile API (${duration}ms):`, error)

    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
