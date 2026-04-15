import { getSupabaseBrowserClient } from "@/lib/supabase/client"

// Export a singleton supabase client instance
export const supabase = getSupabaseBrowserClient()
