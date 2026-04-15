"use client"

export type UserRole =
  | "admin"
  | "director"
  | "hod"
  | "regional-manager"
  | "marketing-head"
  | "marketing-staff"
  | "regional-marketing"
  | "marketing-head-office"
  | "accounts"
  | "regional-accounts"
  | "staff"
  | "non-staff"

export interface RolePermissions {
  canViewAllLocations: boolean
  canViewAllRegions: boolean
  canViewOwnLocationOnly: boolean
  canViewOwnRequestsOnly: boolean
  canApprove: boolean
  canManageUsers: boolean
  canAccessFinancials: boolean
  scope: "global" | "regional" | "location" | "department" | "department-location" | "own"
}

export function getRolePermissions(role: UserRole | string): RolePermissions {
  const permissions: Record<string, RolePermissions> = {
    admin: {
      canViewAllLocations: true,
      canViewAllRegions: true,
      canViewOwnLocationOnly: false,
      canViewOwnRequestsOnly: false,
      canApprove: true,
      canManageUsers: true,
      canAccessFinancials: true,
      scope: "global",
    },
    director: {
      canViewAllLocations: true,
      canViewAllRegions: true,
      canViewOwnLocationOnly: false,
      canViewOwnRequestsOnly: false,
      canApprove: true,
      canManageUsers: false,
      canAccessFinancials: true,
      scope: "global",
    },
    hod: {
      canViewAllLocations: false,
      canViewAllRegions: false,
      canViewOwnLocationOnly: false,
      canViewOwnRequestsOnly: false,
      canApprove: true,
      canManageUsers: false,
      canAccessFinancials: false,
      scope: "department",
    },
    "regional-manager": {
      canViewAllLocations: false,
      canViewAllRegions: false,
      canViewOwnLocationOnly: true,
      canViewOwnRequestsOnly: false,
      canApprove: true,
      canManageUsers: false,
      canAccessFinancials: false,
      scope: "department-location",
    },
    "marketing-head": {
      canViewAllLocations: true,
      canViewAllRegions: true,
      canViewOwnLocationOnly: false,
      canViewOwnRequestsOnly: false,
      canApprove: true,
      canManageUsers: false,
      canAccessFinancials: false,
      scope: "global",
    },
    "marketing-staff": {
      canViewAllLocations: false,
      canViewAllRegions: true,
      canViewOwnLocationOnly: false,
      canViewOwnRequestsOnly: false,
      canApprove: false,
      canManageUsers: false,
      canAccessFinancials: false,
      scope: "regional",
    },
    "regional-marketing": {
      canViewAllLocations: false,
      canViewAllRegions: false,
      canViewOwnLocationOnly: true,
      canViewOwnRequestsOnly: false,
      canApprove: true,
      canManageUsers: false,
      canAccessFinancials: false,
      scope: "location",
    },
    "marketing-head-office": {
      canViewAllLocations: false,
      canViewAllRegions: true,
      canViewOwnLocationOnly: false,
      canViewOwnRequestsOnly: false,
      canApprove: false,
      canManageUsers: false,
      canAccessFinancials: false,
      scope: "regional",
    },
    accounts: {
      canViewAllLocations: false,
      canViewAllRegions: false,
      canViewOwnLocationOnly: false,
      canViewOwnRequestsOnly: true,
      canApprove: false,
      canManageUsers: false,
      canAccessFinancials: true,
      scope: "own",
    },
    "regional-accounts": {
      canViewAllLocations: false,
      canViewAllRegions: true,
      canViewOwnLocationOnly: false,
      canViewOwnRequestsOnly: false,
      canApprove: false,
      canManageUsers: false,
      canAccessFinancials: true,
      scope: "regional",
    },
    staff: {
      canViewAllLocations: false,
      canViewAllRegions: false,
      canViewOwnLocationOnly: false,
      canViewOwnRequestsOnly: true,
      canApprove: false,
      canManageUsers: false,
      canAccessFinancials: false,
      scope: "own",
    },
    "non-staff": {
      canViewAllLocations: false,
      canViewAllRegions: false,
      canViewOwnLocationOnly: false,
      canViewOwnRequestsOnly: true,
      canApprove: false,
      canManageUsers: false,
      canAccessFinancials: false,
      scope: "own",
    },
  }

  return (
    permissions[role] || {
      canViewAllLocations: false,
      canViewAllRegions: false,
      canViewOwnLocationOnly: false,
      canViewOwnRequestsOnly: true,
      canApprove: false,
      canManageUsers: false,
      canAccessFinancials: false,
      scope: "own",
    }
  )
}

export function filterDataByRole<T extends { location?: string; createdBy?: string; region?: string }>(
  data: T[],
  userRole: UserRole | string,
  userLocation?: string,
  userId?: string,
  userRegion?: string,
): T[] {
  const permissions = getRolePermissions(userRole)

  if (!permissions) {
    return []
  }

  if (permissions.scope === "global") {
    return data
  }

  if (permissions.scope === "regional" && userRegion) {
    return data.filter((item) => item.region === userRegion || item.location === userLocation)
  }

  if (permissions.scope === "location" && userLocation) {
    return data.filter((item) => item.location === userLocation)
  }

  if (permissions.scope === "own" && userId) {
    return data.filter((item) => item.createdBy === userId)
  }

  return []
}
