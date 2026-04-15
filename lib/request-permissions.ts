import { normalizeRoleName } from "@/lib/roles"

interface LocationInfo {
  type?: string | null
  location_type?: string | null
}

interface PestRequestLike {
  requested_by?: string | null
  status?: string | null
  hod_approved?: boolean | null
  assigned_to?: string | null
  claimed_by?: string | null
  marketing_processed_by_head?: boolean | null
  has_marketing_assignment?: boolean | null  // NEW: Set if marketing has assigned the request
  location?: LocationInfo | null
  location_type?: string | null
  [key: string]: unknown
}

const ownerEditableRoles = new Set(["staff", "non-staff", "client"])
const lockedStatuses = new Set(["approved", "completed", "in progress"])

const getLocationType = (request: PestRequestLike): string => {
  const fromLocation = request.location as LocationInfo | null | undefined
  return (
    (fromLocation?.type ?? fromLocation?.location_type ?? request.location_type ?? "")
      .toString()
      .toLowerCase()
  )
}

export const canEditPestRequest = (
  request: PestRequestLike | null | undefined,
  userId?: string | null,
  userRole?: string | null,
): boolean => {
  if (!request || !userId) {
    return false
  }

  const normalizedRole = normalizeRoleName(userRole ?? "")
  if (!ownerEditableRoles.has(normalizedRole)) {
    return false
  }

  if (request.requested_by !== userId) {
    return false
  }

  if (request.marketing_processed_by_head) {
    return false
  }

  const status = (request.status ?? "").toString().toLowerCase()
  if (lockedStatuses.has(status)) {
    return false
  }

  if (status === "hod-approved" || request.hod_approved) {
    const locationType = getLocationType(request)
    if (!locationType || locationType === "head-office") {
      return false
    }
  }

  const assignedTo = (request.assigned_to ?? "").toString()
  if (assignedTo && assignedTo !== userId) {
    return false
  }

  const claimedBy = (request.claimed_by ?? "").toString()
  if (claimedBy && claimedBy !== userId) {
    return false
  }

  // CRITICAL: Cannot edit or delete if marketing department has assigned the request
  if (request.has_marketing_assignment) {
    return false
  }

  return true
}
