import { getSupabaseBrowserClient } from "@/lib/supabase/client"

export function getSupabaseClient() {
  return getSupabaseBrowserClient()
}

// Lazy proxy to avoid creating the browser client during module import
export const supabase = new Proxy({} as ReturnType<typeof getSupabaseBrowserClient>, {
  get(_target, property) {
    const client = getSupabaseBrowserClient()
    const value = client[property as keyof typeof client]
    return typeof value === "function" ? value.bind(client) : value
  },
})
