import { createClient, type SupabaseClient } from "@supabase/supabase-js"

let supabaseAdminClient: SupabaseClient | null = null
let hasLoggedMissingSupabaseEnv = false

function getSupabaseAdminEnv() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return null
  }

  return { supabaseUrl, serviceRoleKey }
}

export function createUnavailableSupabaseClient(message: string) {
  if (!hasLoggedMissingSupabaseEnv) {
    console.warn(`[Supabase] ${message}`)
    hasLoggedMissingSupabaseEnv = true
  }

  const result = {
    data: { user: null, session: null },
    error: new Error(message),
    count: null,
    status: 500,
    statusText: "Supabase environment not configured",
  }

  const chain = new Proxy(function () {}, {
    get(_target, property) {
      if (property === "then") {
        return (onFulfilled?: (value: typeof result) => unknown, onRejected?: (reason: unknown) => unknown) =>
          Promise.resolve(result).then(onFulfilled, onRejected)
      }

      if (property === "catch") {
        return (onRejected?: (reason: unknown) => unknown) => Promise.resolve(result).catch(onRejected)
      }

      if (property === "finally") {
        return (onFinally?: () => void) => Promise.resolve(result).finally(onFinally)
      }

      return chain
    },
    apply() {
      return chain
    },
  })

  return chain as unknown as SupabaseClient
}

/**
 * Creates a Supabase admin client with service role key.
 * This client bypasses Row Level Security (RLS) and should only be used
 * for administrative operations on the server side.
 *
 * @returns Supabase client with admin privileges
 */
export function getSupabaseAdminClient() {
  if (supabaseAdminClient) {
    return supabaseAdminClient
  }

  const env = getSupabaseAdminEnv()

  if (!env) {
    return createUnavailableSupabaseClient(
      "Missing Supabase environment variables. Set NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY.",
    )
  }

  supabaseAdminClient = createClient(env.supabaseUrl, env.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

  return supabaseAdminClient
}
