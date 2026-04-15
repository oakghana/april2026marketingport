"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { normalizeRoleName } from "@/lib/roles"
import { hasRoutePermission, getUnauthorizedRedirect, getAllowedRolesForRoute } from "@/lib/route-permissions"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ShieldAlert, ArrowLeft } from "lucide-react"

interface RouteGuardProps {
  children: React.ReactNode
  requiredRoles?: string[]
  fallback?: React.ReactNode
  redirectOnUnauthorized?: boolean
}

/**
 * RouteGuard Component
 * Protects page content by verifying user has required role
 * 
 * @example
 * <RouteGuard requiredRoles={["accounts", "director"]}>
 *   <InvoiceRaisePage />
 * </RouteGuard>
 */
export function RouteGuard({
  children,
  requiredRoles,
  fallback,
  redirectOnUnauthorized = false,
}: RouteGuardProps) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [checking, setChecking] = useState(true)
  const [authorized, setAuthorized] = useState(false)

  useEffect(() => {
    if (!loading) {
      // User not logged in
      if (!user) {
        if (redirectOnUnauthorized) {
          router.push("/?error=unauthorized")
        }
        setAuthorized(false)
        setChecking(false)
        return
      }

      // Normalize role to handle variations like "Regional Account" → "regional-accounts"
      // Normalize role to handle variations like "Regional Account" → "regional-accounts"
      const userRole = normalizeRoleName(user.role_name) || ""
      
      // Check if user has required role
      if (requiredRoles && requiredRoles.length > 0) {
        const hasRole = requiredRoles.some(
          role => role.toLowerCase() === userRole.toLowerCase()
        )
        
        if (!hasRole) {
          console.log("[RouteGuard] Access denied:", { userRole, requiredRoles })
          if (redirectOnUnauthorized) {
            router.push(`/dashboard?error=unauthorized&message=Access denied. Required role: ${requiredRoles.join(", ")}`)
          }
          setAuthorized(false)
          setChecking(false)
          return
        }
      }

      // User is authorized
      setAuthorized(true)
      setChecking(false)
    }
  }, [user, loading, requiredRoles, redirectOnUnauthorized, router])

  // Show loading state
  if (loading || checking) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  // Show unauthorized message
  if (!authorized) {
    if (fallback) {
      return <>{fallback}</>
    }

    return (
      <div className="container max-w-2xl mx-auto py-12 px-4">
        <Card className="border-destructive">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-6 w-6 text-destructive" />
              <CardTitle className="text-destructive">Access Denied</CardTitle>
            </div>
            <CardDescription>
              You don't have permission to access this page.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-muted p-4">
              <p className="text-sm text-muted-foreground mb-2">
                <strong>Your Role:</strong> {user?.role_name || "Unknown"}
              </p>
              {requiredRoles && requiredRoles.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  <strong>Required Roles:</strong> {requiredRoles.join(", ")}
                </p>
              )}
            </div>
            
            <p className="text-sm text-muted-foreground">
              This page is restricted to specific user roles. If you believe you should have access, 
              please contact your administrator.
            </p>

            <div className="flex gap-2">
              <Button onClick={() => router.back()} variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Go Back
              </Button>
              <Button onClick={() => router.push("/dashboard")}>
                Go to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // User is authorized, render children
  return <>{children}</>
}

/**
 * Hook to check if current user has permission for current route
 */
export function useRoutePermission(pathname?: string) {
  const { user, loading } = useAuth()
  const [hasPermission, setHasPermission] = useState(false)
  const [allowedRoles, setAllowedRoles] = useState<string[]>([])

  useEffect(() => {
    if (!loading && user && pathname) {
      const userRole = normalizeRoleName(user.role_name) || ""
      const permission = hasRoutePermission(pathname, userRole)
      const roles = getAllowedRolesForRoute(pathname)
      
      setHasPermission(permission)
      setAllowedRoles(roles)
    }
  }, [user, loading, pathname])

  return {
    hasPermission,
    allowedRoles,
    loading,
    userRole: user?.role_name || "",
  }
}
