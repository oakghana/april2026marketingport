import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/admin-client"
import { hasRoutePermission, getUnauthorizedRedirect, getAllowedRolesForRoute } from "@/lib/route-permissions"

const userActiveCache = new Map<string, { isActive: boolean; timestamp: number }>()
const userRoleCache = new Map<string, { role: string; timestamp: number }>()
const CACHE_TTL = 60 * 1000 // 1 minute cache

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          response = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        },
      },
    },
  )

  // Refresh session if expired - required for Server Components
  // This will automatically refresh the session if it's expired
  const {
    data: { session },
  } = await supabase.auth.getSession()

  // If user is not logged in and trying to access protected routes, redirect to login
  const isAuthPage = request.nextUrl.pathname === "/" || request.nextUrl.pathname.startsWith("/auth")
  const isProtectedRoute = request.nextUrl.pathname.startsWith("/dashboard")

  if (!session && isProtectedRoute) {
    const redirectUrl = new URL("/", request.url)
    redirectUrl.searchParams.set("error", "session_expired")
    return NextResponse.redirect(redirectUrl)
  }

  if (session && isProtectedRoute) {
    try {
      const userId = session.user.id
      const now = Date.now()
      const pathname = request.nextUrl.pathname

      // Check cache first
      const cachedActive = userActiveCache.get(userId)
      const cachedRole = userRoleCache.get(userId)
      
      let isActive = false
      let userRole: string | null = null

      if (cachedActive && cachedRole && now - cachedActive.timestamp < CACHE_TTL && now - cachedRole.timestamp < CACHE_TTL) {
        // Use cached values
        isActive = cachedActive.isActive
        userRole = cachedRole.role
      } else {
        // Cache miss or expired, query database
        const adminClient = getSupabaseAdminClient()
        const { data: profile, error } = await adminClient
          .from("user_profiles")
          .select("is_active, roles!user_profiles_role_id_fkey(name)")
          .eq("id", userId)
          .single()

        if (error) {
          console.error("[Middleware] Error checking user status:", error)
          // Allow access if check fails to prevent blocking legitimate users
          return response
        }

        if (profile) {
          isActive = profile.is_active
          userRole = (profile.roles as any)?.name || null

          // Update cache
          userActiveCache.set(userId, {
            isActive,
            timestamp: now,
          })

          userRoleCache.set(userId, {
            role: userRole || "",
            timestamp: now,
          })

          // Clean up old cache entries (keep cache size manageable)
          if (userActiveCache.size > 1000) {
            for (const [key, value] of userActiveCache.entries()) {
              if (now - value.timestamp > CACHE_TTL) {
                userActiveCache.delete(key)
                userRoleCache.delete(key)
              }
            }
          }
        }
      }

      // Check if user is active
      if (!isActive) {
        console.log("[Middleware] Blocking inactive user:", userId)
        await supabase.auth.signOut()

        const redirectUrl = new URL("/", request.url)
        redirectUrl.searchParams.set("error", "account_inactive")
        redirectUrl.searchParams.set("message", "Your account has been deactivated or is pending approval.")
        return NextResponse.redirect(redirectUrl)
      }

      // Check role-based route permissions
      const hasPermission = hasRoutePermission(pathname, userRole)
      
      if (!hasPermission) {
        console.log("[Middleware] Access denied:", { userId, userRole, pathname })
        const allowedRoles = getAllowedRolesForRoute(pathname)
        
        const redirectUrl = new URL(getUnauthorizedRedirect(pathname), request.url)
        redirectUrl.searchParams.set("error", "unauthorized")
        redirectUrl.searchParams.set("message", `Access denied. This page requires one of these roles: ${allowedRoles.join(", ")}`)
        
        return NextResponse.redirect(redirectUrl)
      }

    } catch (error) {
      console.error("[Middleware] Error checking user status:", error)
      // Allow access if check fails to prevent blocking legitimate users
    }
  }

  // If user is logged in and trying to access login page, redirect to dashboard
  if (session && isAuthPage) {
    return NextResponse.redirect(new URL("/dashboard", request.url))
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - api routes
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|api).*)",
  ],
}
