export function normalizeRoleName(role?: string | null): string {
  if (!role) {
    return ""
  }

  // Normalize role names to match navigation role keys
  const lowerRole = role.toLowerCase().trim()
  const slugRole = lowerRole.replace(/\s+/g, "-")
  
  // Map various role variations to standardized names
  if (slugRole === "regional-manager") {
    return "hod"
  }

  if (slugRole === "marketing-regional") {
    return "regional-marketing"
  }

  // Map Regional Account to regional-accounts (for menu filtering)
  if (slugRole === "regional-account") {
    return "regional-accounts"
  }

  // Handle legacy naming for head office marketing staff roles
  if ([
    "head-office-marketing",
    "head-office-marketing-staff",
    "marketing-head-office-staff",
    "ho-marketing-staff",
    "marketing-staff-ho",
  ].includes(slugRole)) {
    return "marketing-staff-ho"
  }

  // Return lowercase version for consistency
  return slugRole
}

export function isRegionalMarketingRole(role?: string | null): boolean {
  return normalizeRoleName(role) === "regional-marketing"
}

export function isRegionalMarketingHeadRole(role?: string | null): boolean {
  return normalizeRoleName(role) === "regional-marketing-head"
}
