"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { CheckCircle, X } from "lucide-react"
import Image from "next/image"

interface CompletionNotification {
  id: string
  requestType: string
  requestId: string
  requestNumber?: string
  completedBy: string
  completedAt: string
  message?: string
}

interface CompletionNotificationModalProps {
  isOpen: boolean
  onClose: () => void
  notifications: CompletionNotification[]
}

export function CompletionNotificationModal({
  isOpen,
  onClose,
  notifications
}: CompletionNotificationModalProps) {
  if (notifications.length === 0) return null

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getRequestTypeName = (type: string) => {
    const typeMap: Record<string, string> = {
      pest: "Pest Control",
      card: "Business Card",
      flight: "Flight Booking",
      hotel: "Hotel Booking"
    }
    return typeMap[type] || type
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader className="space-y-4">
          {/* Company Logo */}
          <div className="flex justify-center">
            <div className="relative w-20 h-20">
              <Image
                src="/images/cocobod-logo.png"
                alt="QCC Ghana Limited"
                fill
                className="object-contain"
                priority
              />
            </div>
          </div>

          <DialogTitle className="text-center text-xl font-semibold">
            Request Completion Notification
          </DialogTitle>
          
          <DialogDescription className="text-center text-sm text-muted-foreground">
            Your request{notifications.length > 1 ? "s have" : " has"} been completed and {notifications.length > 1 ? "are" : "is"} ready for your review.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className="border rounded-lg p-4 space-y-3 bg-green-50/50 border-green-200"
            >
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="font-medium text-sm">
                    {getRequestTypeName(notification.requestType)} Request
                  </div>
                  
                  {notification.requestNumber && (
                    <div className="text-xs text-muted-foreground">
                      Request #{notification.requestNumber}
                    </div>
                  )}

                  <div className="text-xs space-y-1 text-muted-foreground">
                    <div>
                      <span className="font-medium">Completed by:</span> {notification.completedBy}
                    </div>
                    <div>
                      <span className="font-medium">Date:</span> {formatDate(notification.completedAt)}
                    </div>
                  </div>

                  {notification.message && (
                    <div className="text-xs mt-2 p-2 bg-white rounded border border-green-200">
                      <span className="font-medium">Message:</span> {notification.message}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <p className="text-xs text-center text-muted-foreground">
            Please review the completed request{notifications.length > 1 ? "s" : ""} in your dashboard. 
            For any concerns, contact the Marketing Department.
          </p>
          
          <div className="flex gap-2">
            <Button
              onClick={onClose}
              variant="outline"
              className="flex-1"
              size="sm"
            >
              <X className="w-4 h-4 mr-2" />
              Dismiss
            </Button>
            <Button
              onClick={() => {
                onClose()
                window.location.href = "/dashboard"
              }}
              className="flex-1 bg-green-600 hover:bg-green-700"
              size="sm"
            >
              View Dashboard
            </Button>
          </div>
        </div>

        <div className="text-center pt-2 border-t">
          <p className="text-xs text-muted-foreground">
            <strong>QCC Ghana Limited</strong> • Quality • Compliance • Care
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            marketing@qccgh.com
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
