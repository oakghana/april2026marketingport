"use client"

import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Bell, X, Check, AlertCircle, Info, Sparkles } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"

interface Notification {
  id: string
  type: "status_change" | "assignment" | "approval" | "payment" | "general"
  title: string
  message: string
  emoji?: string
  link?: string
  created_at: string
  read: boolean
  priority: "low" | "medium" | "high"
}

const getNotificationIcon = (type: string, emoji?: string) => {
  if (emoji) return <span className="text-3xl">{emoji}</span>
  
  switch (type) {
    case "status_change":
      return <AlertCircle className="h-8 w-8 text-blue-500" />
    case "assignment":
      return <Sparkles className="h-8 w-8 text-purple-500" />
    case "approval":
      return <Check className="h-8 w-8 text-green-500" />
    case "payment":
      return <span className="text-3xl">💰</span>
    default:
      return <Bell className="h-8 w-8 text-gray-500" />
  }
}

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "high":
      return "bg-red-100 border-red-300 dark:bg-red-950 dark:border-red-800"
    case "medium":
      return "bg-yellow-100 border-yellow-300 dark:bg-yellow-950 dark:border-yellow-800"
    default:
      return "bg-blue-100 border-blue-300 dark:bg-blue-950 dark:border-blue-800"
  }
}

export function FlashNotificationsModal() {
  const { user } = useAuth()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!user) return

    const fetchNotifications = async () => {
      setLoading(true)
      try {
        const response = await fetch("/api/notifications/flash")
        const result = await response.json()

        if (result.success && result.data?.length > 0) {
          setNotifications(result.data)
          setOpen(true)
        }
      } catch (error) {
        console.error("[Flash Notifications] Error fetching:", error)
      } finally {
        setLoading(false)
      }
    }

    // Fetch notifications on mount (login)
    fetchNotifications()

    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000)

    return () => clearInterval(interval)
  }, [user])

  const markAsRead = async (notificationId: string) => {
    try {
      await fetch(`/api/notifications/${notificationId}/read`, {
        method: "PATCH",
      })
      
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId))
      
      if (notifications.length === 1) {
        setOpen(false)
      }
    } catch (error) {
      console.error("[Flash Notifications] Error marking as read:", error)
    }
  }

  const handleNotificationClick = (notification: Notification) => {
    if (notification.link) {
      router.push(notification.link)
    }
    markAsRead(notification.id)
  }

  const dismissAll = async () => {
    try {
      await fetch("/api/notifications/mark-all-read", {
        method: "PATCH",
      })
      setNotifications([])
      setOpen(false)
    } catch (error) {
      console.error("[Flash Notifications] Error dismissing all:", error)
    }
  }

  if (!open || notifications.length === 0) return null

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-purple-600 animate-bounce" />
            New Notifications
            <Badge variant="secondary" className="ml-2">
              {notifications.length}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            You have {notifications.length} new {notifications.length === 1 ? "notification" : "notifications"}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-3 py-4">
          {notifications.map((notification, index) => (
            <Card
              key={notification.id}
              className={`cursor-pointer hover:shadow-md transition-all ${getPriorityColor(notification.priority)} border-2`}
              onClick={() => handleNotificationClick(notification)}
              style={{
                animation: `slideInRight 0.3s ease-out ${index * 0.1}s both`,
              }}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 mt-1">
                    {getNotificationIcon(notification.type, notification.emoji)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-sm text-foreground">
                        {notification.title}
                      </h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 flex-shrink-0"
                        onClick={(e) => {
                          e.stopPropagation()
                          markAsRead(notification.id)
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">
                      {notification.message}
                    </p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs text-muted-foreground">
                        {new Date(notification.created_at).toLocaleString()}
                      </span>
                      {notification.priority === "high" && (
                        <Badge variant="destructive" className="text-xs">
                          Urgent
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Separator />

        <div className="flex justify-between items-center pt-2">
          <Button variant="ghost" size="sm" onClick={dismissAll}>
            Dismiss All
          </Button>
          <Button variant="default" size="sm" onClick={() => setOpen(false)}>
            Close
          </Button>
        </div>

        <style jsx>{`
          @keyframes slideInRight {
            from {
              opacity: 0;
              transform: translateX(20px);
            }
            to {
              opacity: 1;
              transform: translateX(0);
            }
          }
        `}</style>
      </DialogContent>
    </Dialog>
  )
}
