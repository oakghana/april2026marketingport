import { normalizeRoleName } from "./roles"

/**
 * Route Permission Configuration
 * Defines which roles can access which routes
 */

export type RoutePermission = {
  path: string
  allowedRoles: string[]
  description: string
  redirectTo?: string // Where to redirect unauthorized users
}

/**
 * Route permissions configuration
 * Routes are matched using startsWith, so parent routes apply to child routes
 */
const marketingCoreRoles = [
  "marketing-head",
  "marketing-head-office",
  "marketing-staff",
  "marketing-staff-ho",
  "regional-marketing",
]

const marketingLeadershipRoles = [...marketingCoreRoles, "hod", "director", "admin"]

export const ROUTE_PERMISSIONS: RoutePermission[] = [
  // Admin-only routes
  {
    path: "/dashboard/admin",
    allowedRoles: ["admin"],
    description: "Admin dashboard and user management",
    redirectTo: "/dashboard"
  },
  {
    path: "/dashboard/users",
    allowedRoles: ["admin"],
    description: "User management",
    redirectTo: "/dashboard"
  },
  {
    path: "/dashboard/test-notifications",
    allowedRoles: ["admin"],
    description: "Notification testing",
    redirectTo: "/dashboard"
  },

  // Director routes
  {
    path: "/dashboard/director",
    allowedRoles: ["director", "admin"],
    description: "Director dashboard and approvals",
    redirectTo: "/dashboard"
  },
  {
    path: "/dashboard/director-approvals",
    allowedRoles: ["director", "admin"],
    description: "Director approval workflows",
    redirectTo: "/dashboard"
  },

  // HOD routes
  {
    path: "/dashboard/hod",
    allowedRoles: ["hod", "director", "admin"],
    description: "HOD dashboard",
    redirectTo: "/dashboard"
  },
  {
    path: "/dashboard/regional-hod",
    allowedRoles: ["hod", "director", "admin"],
    description: "Regional HOD workflows",
    redirectTo: "/dashboard"
  },

  // Accounts routes - CRITICAL: Only accounts, regional-accounts, accounts-head-office, director, admin
  {
    path: "/dashboard/invoices/raise",
    allowedRoles: ["accounts", "regional-accounts", "accounts-head-office", "director", "admin"],
    description: "Raise new invoices - Accounts only",
    redirectTo: "/dashboard/invoices"
  },
  {
    path: "/dashboard/invoices/new",
    allowedRoles: ["accounts", "regional-accounts", "accounts-head-office", "director", "admin"],
    description: "Create new invoices - Accounts only",
    redirectTo: "/dashboard/invoices"
  },
  {
    path: "/dashboard/invoices/edit",
    allowedRoles: ["accounts", "regional-accounts", "accounts-head-office", "director", "admin"],
    description: "Edit invoices - Accounts only",
    redirectTo: "/dashboard/invoices"
  },
  {
    path: "/dashboard/accounts",
    allowedRoles: ["accounts", "regional-accounts", "accounts-head-office", "director", "admin"],
    description: "Accounts dashboard",
    redirectTo: "/dashboard"
  },
  {
    path: "/dashboard/payments",
    allowedRoles: ["accounts", "regional-accounts", "accounts-head-office", "director", "admin"],
    description: "Payment management",
    redirectTo: "/dashboard"
  },

  // Estimate Approvals - Directors only
  {
    path: "/dashboard/estimate-approvals",
    allowedRoles: ["marketing-head", "marketing-head-office", "marketing-staff", "marketing-staff-ho", "director", "admin"],
    description: "Estimate approvals - Marketing leadership",
    redirectTo: "/dashboard"
  },
  
  // Marketing routes
  {
    path: "/dashboard/marketing",
    allowedRoles: marketingLeadershipRoles,
    description: "Marketing dashboard",
    redirectTo: "/dashboard"
  },
  {
    path: "/dashboard/estimates/new",
    allowedRoles: marketingLeadershipRoles,
    description: "Create estimates - Marketing",
    redirectTo: "/dashboard/estimates"
  },

  // Top Management Protocols - HOD, Director, Admin only
  {
    path: "/dashboard/top-management-protocols",
    allowedRoles: ["hod", "director", "admin"],
    description: "Top management protocol approvals",
    redirectTo: "/dashboard"
  },

  // Pest Control Requests - Most roles can view
  {
    path: "/dashboard/pest-control-requests/new",
    allowedRoles: marketingLeadershipRoles,
    description: "Create new pest control requests",
    redirectTo: "/dashboard/pest-control-requests"
  },

  // General read-only access routes (most authenticated users)
  {
    path: "/dashboard/invoices",
    allowedRoles: ["accounts", "regional-accounts", "accounts-head-office", "marketing-head", "marketing-head-office", "regional-marketing", "marketing-staff", "marketing-staff-ho", "hod", "director", "admin"],
    description: "View invoices",
    redirectTo: "/dashboard"
  },
  {
    path: "/dashboard/estimates",
    allowedRoles: ["marketing-head", "marketing-head-office", "regional-marketing", "marketing-staff", "marketing-staff-ho", "accounts", "regional-accounts", "accounts-head-office", "hod", "director", "admin"],
    description: "View estimates",
    redirectTo: "/dashboard"
  },
  {
    path: "/dashboard/payment-summary",
    allowedRoles: ["accounts", "regional-accounts", "accounts-head-office", "marketing-head-office", "director", "admin"],
    description: "View payment summary",
    redirectTo: "/dashboard"
  },
  {
    path: "/dashboard/payment-reminders",
    allowedRoles: ["accounts", "regional-accounts", "accounts-head-office", "director", "admin"],
    description: "Send payment reminders",
    redirectTo: "/dashboard"
  },
  {
    path: "/dashboard/clients",
    allowedRoles: ["accounts", "regional-accounts", "accounts-head-office", "marketing-head", "marketing-head-office", "director", "admin"],
    description: "View client details",
    redirectTo: "/dashboard"
  },
  {
    path: "/dashboard/chemicals",
    allowedRoles: ["accounts", "regional-accounts", "accounts-head-office", "marketing-head", "marketing-head-office", "director", "admin"],
    description: "View chemicals",
    redirectTo: "/dashboard"
  },
  {
    path: "/dashboard/certificates",
    allowedRoles: ["accounts", "accounts-head-office", "marketing-head", "marketing-head-office", "marketing-staff", "marketing-staff-ho", "director", "admin"],
    description: "View and manage service certificates",
    redirectTo: "/dashboard"
  },
  {
    path: "/dashboard/communications",
    allowedRoles: ["marketing-head", "marketing-head-office", "marketing-staff", "marketing-staff-ho", "accounts-head-office", "director", "admin"],
    description: "Communications module",
    redirectTo: "/dashboard"
  },
  {
    path: "/dashboard/pest-control-requests",
    allowedRoles: ["marketing-head", "marketing-head-office", "regional-marketing", "marketing-staff", "marketing-staff-ho", "accounts", "regional-accounts", "hod", "director", "admin"],
    description: "View pest control requests",
    redirectTo: "/dashboard"
  },
]

/**
 * Check if a user role has permission to access a route
 */
export function hasRoutePermission(pathname: string, userRole: string | null | undefined): boolean {
  // Default dashboard access for all authenticated users
  if (pathname === "/dashboard") {
    return true
  }

  if (!userRole) {
    return false
  }

  // Normalize role name using the centralized function (handles "Regional Account" → "regional-accounts")
  const normalizedRole = normalizeRoleName(userRole).toLowerCase()

  // Find the most specific matching route (longest match first)
  const matchingRoutes = ROUTE_PERMISSIONS
    .filter(route => pathname.startsWith(route.path))
    .sort((a, b) => b.path.length - a.path.length)

  if (matchingRoutes.length === 0) {
    // No specific permission defined, allow access to authenticated users
    return true
  }

  // Check the most specific route
  const route = matchingRoutes[0]
  const hasAccess = route.allowedRoles.some(role => role.toLowerCase() === normalizedRole)

  // Debug logging for Regional Account issues
  if (userRole?.toLowerCase().includes("regional") || userRole?.toLowerCase().includes("account")) {
    console.log("[Route Permissions] Debug:", {
      originalRole: userRole,
      normalizedRole,
      pathname,
      allowedRoles: route.allowedRoles,
      hasAccess
    })
  }

  return hasAccess
}

/**
 * Get redirect path for unauthorized access
 */
export function getUnauthorizedRedirect(pathname: string): string {
  const matchingRoutes = ROUTE_PERMISSIONS
    .filter(route => pathname.startsWith(route.path))
    .sort((a, b) => b.path.length - a.path.length)

  if (matchingRoutes.length > 0 && matchingRoutes[0].redirectTo) {
    return matchingRoutes[0].redirectTo
  }

  return "/dashboard"
}

/**
 * Get allowed roles for a specific route
 */
export function getAllowedRolesForRoute(pathname: string): string[] {
  const matchingRoutes = ROUTE_PERMISSIONS
    .filter(route => pathname.startsWith(route.path))
    .sort((a, b) => b.path.length - a.path.length)

  if (matchingRoutes.length > 0) {
    return matchingRoutes[0].allowedRoles
  }

  return [] // Empty array means all authenticated users can access
}
