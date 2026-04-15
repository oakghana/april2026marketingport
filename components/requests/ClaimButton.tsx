"use client";

import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Lock, Unlock } from "lucide-react";
import { useState } from "react";

interface ClaimButtonProps {
  requestId: string;
  requestType: "pest" | "meeting" | "card";
  isClaimed: boolean;
  isClaimedByCurrentUser: boolean;
  onClaimChange?: () => void;
  disabled?: boolean;
}

export function ClaimButton({
  requestId,
  requestType,
  isClaimed,
  isClaimedByCurrentUser,
  onClaimChange,
  disabled = false,
}: ClaimButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleClaim = async () => {
    setIsLoading(true);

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
        toast({
          title: "Failed to claim request",
          description: data.error || "An error occurred",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Request claimed",
        description: data.message || "You can now work on this request",
      });

      // Notify parent component
      if (onClaimChange) {
        onClaimChange();
      }
    } catch (error) {
      console.error("Error claiming request:", error);
      toast({
        title: "Error",
        description: "Failed to claim request. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRelease = async () => {
    setIsLoading(true);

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
        toast({
          title: "Failed to release claim",
          description: data.error || "An error occurred",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Claim released",
        description: data.message || "Request is now available for others",
      });

      // Notify parent component
      if (onClaimChange) {
        onClaimChange();
      }
    } catch (error) {
      console.error("Error releasing claim:", error);
      toast({
        title: "Error",
        description: "Failed to release claim. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Don't show button if claimed by someone else
  if (isClaimed && !isClaimedByCurrentUser) {
    return null;
  }

  // Show release button if claimed by current user
  if (isClaimed && isClaimedByCurrentUser) {
    return (
      <Button
        onClick={handleRelease}
        disabled={isLoading || disabled}
        variant="outline"
        className="gap-2"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Unlock className="h-4 w-4" />
        )}
        Release Claim
      </Button>
    );
  }

  // Show claim button if not claimed
  return (
    <Button
      onClick={handleClaim}
      disabled={isLoading || disabled}
      className="gap-2"
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Lock className="h-4 w-4" />
      )}
      Claim Request
    </Button>
  );
}
