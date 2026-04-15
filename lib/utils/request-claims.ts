/**
 * Request Claims Utility Functions
 * Helper functions for managing request claims in regional marketing
 */

export interface ClaimStatus {
  is_claimed: boolean;
  claimed_by_current_user: boolean;
  can_edit: boolean;
  claimed_by?: string;
  claimed_by_name?: string;
  claimed_at?: string;
  claim_expires_at?: string;
  minutes_remaining?: number;
  message?: string;
}

/**
 * Fetch the claim status of a request
 */
export async function getClaimStatus(
  requestId: string,
  requestType: "pest" | "meeting" | "card"
): Promise<ClaimStatus | null> {
  try {
    const response = await fetch(
      `/api/requests/${requestId}/claim-status?type=${requestType}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      console.error("Failed to fetch claim status:", await response.text());
      return null;
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error fetching claim status:", error);
    return null;
  }
}

/**
 * Claim a request
 */
export async function claimRequest(
  requestId: string,
  requestType: "pest" | "meeting" | "card"
): Promise<{ success: boolean; message: string; data?: any }> {
  try {
    const response = await fetch(`/api/requests/${requestId}/claim`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ type: requestType }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        message: data.error || "Failed to claim request",
      };
    }

    return {
      success: true,
      message: data.message || "Request claimed successfully",
      data,
    };
  } catch (error) {
    console.error("Error claiming request:", error);
    return {
      success: false,
      message: "An error occurred while claiming the request",
    };
  }
}

/**
 * Release a claim on a request
 */
export async function releaseRequest(
  requestId: string,
  requestType: "pest" | "meeting" | "card"
): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch(`/api/requests/${requestId}/release`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ type: requestType }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        message: data.error || "Failed to release claim",
      };
    }

    return {
      success: true,
      message: data.message || "Claim released successfully",
    };
  } catch (error) {
    console.error("Error releasing claim:", error);
    return {
      success: false,
      message: "An error occurred while releasing the claim",
    };
  }
}

/**
 * Check if current user can edit a request based on claim status
 */
export function canEditRequest(claimStatus: ClaimStatus | null): boolean {
  if (!claimStatus) {
    return true; // If we can't fetch status, assume editable (will be blocked by backend)
  }

  return claimStatus.can_edit;
}

/**
 * Format claim expiration time
 */
export function formatClaimExpiration(minutesRemaining: number): string {
  if (minutesRemaining < 0) {
    return "Expired";
  }

  if (minutesRemaining < 60) {
    return `${minutesRemaining} minute${minutesRemaining !== 1 ? "s" : ""} remaining`;
  }

  const hours = Math.floor(minutesRemaining / 60);
  const minutes = minutesRemaining % 60;

  if (minutes === 0) {
    return `${hours} hour${hours !== 1 ? "s" : ""} remaining`;
  }

  return `${hours}h ${minutes}m remaining`;
}

/**
 * Check if a claim is about to expire (within 30 minutes)
 */
export function isClaimExpiringSoon(minutesRemaining: number): boolean {
  return minutesRemaining > 0 && minutesRemaining <= 30;
}

/**
 * Auto-refresh claim status at interval
 */
export function setupClaimStatusRefresh(
  requestId: string,
  requestType: "pest" | "meeting" | "card",
  onStatusChange: (status: ClaimStatus | null) => void,
  intervalMs: number = 60000 // Default: 1 minute
): () => void {
  const refreshStatus = async () => {
    const status = await getClaimStatus(requestId, requestType);
    onStatusChange(status);
  };

  // Initial fetch
  refreshStatus();

  // Set up interval
  const intervalId = setInterval(refreshStatus, intervalMs);

  // Return cleanup function
  return () => clearInterval(intervalId);
}

/**
 * Extend claim when user is actively working (call this on form changes)
 */
export async function extendClaimIfNeeded(
  requestId: string,
  requestType: "pest" | "meeting" | "card",
  currentStatus: ClaimStatus | null
): Promise<void> {
  // Only extend if claimed by current user and expiring soon
  if (
    !currentStatus ||
    !currentStatus.is_claimed ||
    !currentStatus.claimed_by_current_user ||
    !currentStatus.minutes_remaining
  ) {
    return;
  }

  // Extend if less than 30 minutes remaining
  if (isClaimExpiringSoon(currentStatus.minutes_remaining)) {
    await claimRequest(requestId, requestType); // This will extend the claim
  }
}
