"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, AlertCircle, Info, Bell, X } from "lucide-react"
import { cn } from "@/lib/utils"

export interface FlashNotification {
  id: string
  type: "success" | "info" | "warning" | "assignment" | "approval"
  title: string
  message: string
  emoji?: string
  timestamp: Date
  read?: boolean
  actionLabel?: string
  actionUrl?: string
}

interface FlashNotificationModalProps {
  notification: FlashNotification | null
  onClose: () => void
  onAction?: () => void
  autoClose?: boolean
  autoCloseDelay?: number
}

const notificationStyles = {
  success: {
    bg: "bg-gradient-to-br from-green-50 to-emerald-50",
    border: "border-green-200",
    icon: CheckCircle2,
    iconColor: "text-green-600",
    badgeColor: "bg-green-100 text-green-800 border-green-200",
  },
  info: {
    bg: "bg-gradient-to-br from-blue-50 to-sky-50",
    border: "border-blue-200",
    icon: Info,
    iconColor: "text-blue-600",
    badgeColor: "bg-blue-100 text-blue-800 border-blue-200",
  },
  warning: {
    bg: "bg-gradient-to-br from-yellow-50 to-amber-50",
    border: "border-yellow-200",
    icon: AlertCircle,
    iconColor: "text-yellow-600",
    badgeColor: "bg-yellow-100 text-yellow-800 border-yellow-200",
  },
  assignment: {
    bg: "bg-gradient-to-br from-purple-50 to-violet-50",
    border: "border-purple-200",
    icon: Bell,
    iconColor: "text-purple-600",
    badgeColor: "bg-purple-100 text-purple-800 border-purple-200",
  },
  approval: {
    bg: "bg-gradient-to-br from-teal-50 to-cyan-50",
    border: "border-teal-200",
    icon: CheckCircle2,
    iconColor: "text-teal-600",
    badgeColor: "bg-teal-100 text-teal-800 border-teal-200",
  },
}

const defaultEmojis = {
  success: "🎉",
  info: "📢",
  warning: "⚠️",
  assignment: "📋",
  approval: "✅",
}

export function FlashNotificationModal({
  notification,
  onClose,
  onAction,
  autoClose = true,
  autoCloseDelay = 5000,
}: FlashNotificationModalProps) {
  const [timeLeft, setTimeLeft] = useState(autoCloseDelay / 1000)

  useEffect(() => {
    if (!notification || !autoClose) return

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          onClose()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [notification, autoClose, onClose])

  useEffect(() => {
    setTimeLeft(autoCloseDelay / 1000)
  }, [notification, autoCloseDelay])

  if (!notification) return null

  const style = notificationStyles[notification.type]
  const Icon = style.icon
  const emoji = notification.emoji || defaultEmojis[notification.type]

  return (
    <Dialog open={!!notification} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={cn(
          "max-w-md border-2 shadow-2xl animate-in zoom-in-95 duration-300",
          style.bg,
          style.border
        )}
      >
        <DialogHeader className="relative">
          <button
            onClick={onClose}
            className="absolute right-0 top-0 rounded-full p-1 hover:bg-black/5 transition-colors"
            aria-label="Close notification"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-start gap-4 pr-8">
            {/* Emoji/Icon Section */}
            <div className={cn("flex h-14 w-14 items-center justify-center rounded-full", style.badgeColor)}>
              {emoji && <span className="text-3xl">{emoji}</span>}
              {!emoji && <Icon className={cn("h-7 w-7", style.iconColor)} />}
            </div>

            {/* Title and Badge */}
            <div className="flex-1 space-y-2">
              <DialogTitle className="text-lg font-bold text-gray-900">{notification.title}</DialogTitle>
              <Badge variant="outline" className={cn("text-xs font-medium", style.badgeColor)}>
                {notification.type === "success" && "Success"}
                {notification.type === "info" && "Information"}
                {notification.type === "warning" && "Notice"}
                {notification.type === "assignment" && "New Assignment"}
                {notification.type === "approval" && "Approved"}
              </Badge>
            </div>
          </div>
        </DialogHeader>

        {/* Message */}
        <div className="mt-4 space-y-4">
          <p className="text-sm text-gray-700 leading-relaxed">{notification.message}</p>

          {/* Timestamp */}
          <p className="text-xs text-gray-500">
            {new Date(notification.timestamp).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>

          {/* Actions */}
          <div className="flex items-center justify-between gap-3 pt-2">
            {notification.actionLabel && notification.actionUrl ? (
              <>
                <Button
                  onClick={() => {
                    if (onAction) onAction()
                    onClose()
                  }}
                  className={cn("flex-1", style.iconColor)}
                  variant="default"
                >
                  {notification.actionLabel}
                </Button>
                <Button onClick={onClose} variant="outline" className="flex-1">
                  Dismiss
                </Button>
              </>
            ) : (
              <Button onClick={onClose} variant="outline" className="w-full">
                Got it!
              </Button>
            )}
          </div>

          {/* Auto-close timer */}
          {autoClose && timeLeft > 0 && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-gray-500">
                <span>Auto-closing in {timeLeft}s</span>
                <button
                  onClick={() => setTimeLeft(0)}
                  className="hover:text-gray-700 underline"
                >
                  Close now
                </button>
              </div>
              <div className="h-1 w-full bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={cn("h-full transition-all duration-1000 ease-linear", style.iconColor.replace('text', 'bg'))}
                  style={{ width: `${(timeLeft / (autoCloseDelay / 1000)) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
