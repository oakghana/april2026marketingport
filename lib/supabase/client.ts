import { createBrowserClient } from "@supabase/ssr"
import { createUnavailableSupabaseClient } from "./admin-client"

let supabaseClient: ReturnType<typeof createBrowserClient> | null = null

export function getSupabaseBrowserClient() {
  if (supabaseClient) {
    return supabaseClient
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY

  if (!supabaseUrl || !anonKey) {
    return createUnavailableSupabaseClient(
      "Missing Supabase browser environment variables. Set NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    ) as ReturnType<typeof createBrowserClient>
  }

  supabaseClient = createBrowserClient(supabaseUrl, anonKey)

  return supabaseClient
}
