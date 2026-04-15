"use client";

import { Badge } from "@/components/ui/badge";
import { Clock, Lock, User } from "lucide-react";

interface RequestLockBadgeProps {
  isClaimed: boolean;
  isClaimedByCurrentUser: boolean;
  claimedByName?: string;
  minutesRemaining?: number;
}

export function RequestLockBadge({
  isClaimed,
  isClaimedByCurrentUser,
  claimedByName,
  minutesRemaining,
}: RequestLockBadgeProps) {
  if (!isClaimed) {
    return (
      <Badge variant="secondary" className="gap-1">
        <Lock className="h-3 w-3" />
        Available
      </Badge>
    );
  }

  if (isClaimedByCurrentUser) {
    return (
      <Badge variant="default" className="gap-1 bg-green-600">
        <User className="h-3 w-3" />
        Claimed by You
        {minutesRemaining !== undefined && (
          <span className="ml-1 flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {minutesRemaining}m
          </span>
        )}
      </Badge>
    );
  }

  return (
    <Badge variant="destructive" className="gap-1">
      <Lock className="h-3 w-3" />
      Claimed by {claimedByName || "Another User"}
      {minutesRemaining !== undefined && (
        <span className="ml-1 flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {minutesRemaining}m
        </span>
      )}
    </Badge>
  );
}
