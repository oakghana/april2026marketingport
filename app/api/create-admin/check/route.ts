import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Check if required tables exist by trying to query them
    const { error: rolesError } = await supabase.from("roles").select("id").limit(1)

    const { error: deptsError } = await supabase.from("departments").select("id").limit(1)

    const { error: locsError } = await supabase.from("locations").select("id").limit(1)

    const ready = !rolesError && !deptsError && !locsError

    return NextResponse.json({
      ready,
      errors: {
        roles: rolesError?.message,
        departments: deptsError?.message,
        locations: locsError?.message,
      },
    })
  } catch (error) {
    return NextResponse.json(
      {
        ready: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
