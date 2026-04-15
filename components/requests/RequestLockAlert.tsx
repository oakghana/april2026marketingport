"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Clock } from "lucide-react";

interface RequestLockAlertProps {
  isClaimed: boolean;
  isClaimedByCurrentUser: boolean;
  claimedByName?: string;
  minutesRemaining?: number;
}

export function RequestLockAlert({
  isClaimed,
  isClaimedByCurrentUser,
  claimedByName,
  minutesRemaining,
}: RequestLockAlertProps) {
  // Don't show if not claimed
  if (!isClaimed) {
    return null;
  }

  // Show success alert if claimed by current user
  if (isClaimedByCurrentUser) {
    return (
      <Alert className="border-green-500 bg-green-50">
        <Clock className="h-4 w-4 text-green-600" />
        <AlertTitle className="text-green-900">You have claimed this request</AlertTitle>
        <AlertDescription className="text-green-800">
          You can work on this request. Your claim will expire in {minutesRemaining} minutes.
          {minutesRemaining && minutesRemaining < 30 && (
            <span className="ml-1 font-semibold">
              (Claim will auto-renew when you save changes)
            </span>
          )}
        </AlertDescription>
      </Alert>
    );
  }

  // Show warning alert if claimed by someone else
  return (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Request is currently locked</AlertTitle>
      <AlertDescription>
        This request is being worked on by <strong>{claimedByName || "another user"}</strong>.
        {minutesRemaining !== undefined && (
          <>
            {" "}
            The claim will expire in <strong>{minutesRemaining} minutes</strong>.
          </>
        )}
        {" "}
        You cannot edit this request until it is released.
      </AlertDescription>
    </Alert>
  );
}
