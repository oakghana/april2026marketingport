import { createClient } from "@supabase/supabase-js"

/**
 * Creates a Supabase admin client with service role key.
 * This client bypasses Row Level Security (RLS) and should only be used
 * for administrative operations on the server side.
 *
 * @returns Supabase client with admin privileges
 */
export function getSupabaseAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
