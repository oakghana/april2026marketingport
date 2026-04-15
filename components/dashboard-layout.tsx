"use client"

import type React from "react"
import { useEffect, useState, useMemo, useCallback } from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { CompletionNotificationModal } from "@/components/ui/completion-notification-modal"
import { FlashNotificationModal, type FlashNotification } from "@/components/notifications/flash-notification-modal"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LayoutDashboard, CheckSquare, Mail, CreditCard, DollarSign, Settings, LogOut, Menu, X, Building2, Bug, Calendar, CarIcon as CardIcon, Users, Database, Plane, Hotel, FileText, ChevronLeft, ChevronRight, ExternalLink, HelpCircle, History, MessageSquare, Award, Bell } from "lucide-react"
import { cn } from "@/lib/utils"
import { normalizeRoleName } from "@/lib/roles"

interface NavItem {
  label: string
  href: string
  icon: React.ElementType
  roles: string[]
  countKey?: string
}

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: [
      "admin",
      "director",
      "hod",
      "marketing-head",
      "marketing-head-office",
      "marketing-staff",
      "marketing-staff-ho",
      "regional-marketing",
      "regional-marketing-head",
      "regional-accounts",
      "accounts",
      "staff",
      "non-staff",
      "client",
    ],
  },
  {
    label: "Pest Requests",
    href: "/dashboard/pest-requests",
    icon: Bug,
    roles: [
      "director",
      "hod",
      "marketing-head",
      "marketing-head-office",
      "marketing-staff",
      "marketing-staff-ho",
      "regional-marketing",
      "regional-marketing-head",
      "staff",
      "non-staff",
      "client",
    ],
    countKey: "pestRequests",
  },
  {
    label: "Meeting Requests",
    href: "/dashboard/meeting-requests",
    icon: Calendar,
    roles: [
      "director",
      "hod",
      "marketing-head",
      "marketing-head-office",
      "marketing-staff",
      "marketing-staff-ho",
      "regional-marketing",
      "regional-marketing-head",
      "staff",
    ],
    countKey: "meetingRequests",
  },
  {
    label: "Card Requests",
    href: "/dashboard/card-requests",
    icon: CardIcon,
    roles: ["marketing-head", "marketing-head-office", "marketing-staff", "marketing-staff-ho"],
    countKey: "cardRequests",
  },
  {
    label: "Flight Requests",
    href: "/dashboard/marketing/flights",
    icon: Plane,
    roles: ["marketing-head", "marketing-head-office", "marketing-staff", "marketing-staff-ho"], // Remove regional-marketing-head
    countKey: "flightRequests",
  },
  {
    label: "Hotel Requests",
    href: "/dashboard/marketing/hotels",
    icon: Hotel,
    roles: ["marketing-head", "marketing-head-office", "marketing-staff", "marketing-staff-ho"], // Remove regional-marketing-head
    countKey: "hotelRequests",
  },
  {
    label: "Protocol Service",
    href: "/dashboard/marketing/protocol",
    icon: FileText,
    roles: ["marketing-head", "marketing-head-office", "marketing-staff", "marketing-staff-ho"], // Only head office marketing
    countKey: "protocolRequests",
  },
  {
    label: "Certificates",
    href: "/dashboard/marketing/certificates",
    icon: FileText,
    roles: ["marketing-head", "marketing-head-office"], // Only HO Marketing Head
    countKey: "certificates",
  },
  {
    label: "Estimates",
    href: "/dashboard/estimates",
    icon: FileText,
    roles: [
      "marketing-head",
      "marketing-head-office",
      "marketing-staff",
      "marketing-staff-ho",
      "director",
      "regional-marketing",
      "regional-marketing-head",
    ], // HO head and regional can access estimates
    countKey: "estimates",
  },
  {
    label: "Estimate Approvals",
    href: "/dashboard/estimate-approvals",
    icon: CheckSquare,
    roles: ["marketing-head-office", "marketing-head"], // Only HO Marketing Heads can approve estimates
    countKey: "estimateApprovals",
  },
  {
    label: "Regional Marketing Approvals",
    href: "/dashboard/regional-marketing-approvals",
    icon: CheckSquare,
    roles: ["regional-marketing-head"], // Only Regional Marketing Heads approve their staff's estimates
    countKey: "regionalMarketingApprovals",
  },
  {
    label: "HOD Approvals",
    href: "/dashboard/hod-approvals",
    icon: CheckSquare,
    roles: ["hod"],
    countKey: "hodApprovals",
  },
  {
    label: "Approval History",
    href: "/dashboard/approval-history",
    icon: History,
    roles: ["director"], // Only directors
  },
  {
    label: "Approvals",
    href: "/dashboard/approvals",
    icon: CheckSquare,
    roles: ["marketing-head-office"],
    countKey: "approvals",
  },
  {
    label: "Director Approvals",
    href: "/dashboard/director-approvals",
    icon: CheckSquare,
    roles: ["director"],
    countKey: "directorApprovals",
  },
  {
    label: "Regional HOD Approvals",
    href: "/dashboard/regional-hod-approvals",
    icon: CheckSquare,
    roles: ["hod"],
    countKey: "regionalHodApprovals",
  },
  {
    label: "Regional HOD Estimate Approvals",
    href: "/dashboard/regional-hod-estimate-approvals",
    icon: CheckSquare,
    roles: ["hod"],
    countKey: "regionalHodEstimateApprovals",
  },
  {
    label: "Director Discount Approvals",
    href: "/dashboard/director-discount-approvals",
    icon: CheckSquare,
    roles: ["director"],
    countKey: "directorDiscountApprovals",
  },
  {
    label: "Dashboard",
    href: "/dashboard/accounts",
    icon: LayoutDashboard,
    roles: ["accounts-head-office"],
  },
  {
    label: "Raise Invoice",
    href: "/dashboard/invoices/raise",
    icon: FileText,
    roles: ["accounts", "regional-accounts", "accounts-head-office"],
  },
  {
    label: "All Invoices",
    href: "/dashboard/invoices",
    icon: CreditCard,
    roles: ["accounts", "regional-accounts", "accounts-head-office", "director"],
  },
  {
    label: "Payment Summary",
    href: "/dashboard/payment-summary",
    icon: DollarSign,
    roles: ["marketing-head-office", "accounts", "regional-accounts", "accounts-head-office", "director"],
  },
  {
    label: "Payment Receipts",
    href: "/dashboard/payments/receipts",
    icon: FileText,
    roles: ["accounts", "regional-accounts", "accounts-head-office"],
  },
  {
    label: "All Chemicals",
    href: "/dashboard/chemicals",
    icon: Bug,
    roles: ["accounts", "accounts-head-office"],
  },
  {
    label: "Service Certificates",
    href: "/dashboard/certificates",
    icon: Award,
    roles: ["marketing-head", "marketing-head-office", "marketing-staff", "marketing-staff-ho"],
  },
  {
    label: "Client Details",
    href: "/dashboard/clients",
    icon: Users,
    roles: ["accounts", "regional-accounts", "accounts-head-office"],
  },
  {
    label: "Send Payment Reminders",
    href: "/dashboard/payment-reminders",
    icon: Mail,
    roles: ["accounts", "regional-accounts", "accounts-head-office"],
  },
  {
    label: "Communications",
    href: "/dashboard/communications",
    icon: Mail,
    roles: ["marketing-head", "marketing-head-office", "marketing-staff", "marketing-staff-ho"], // HO marketing users can access communications
  },
  {
    label: "Feedback",
    href: "/dashboard/feedback",
    icon: MessageSquare,
    roles: [
      "marketing-head",
      "marketing-head-office",
      "marketing-staff",
      "marketing-staff-ho",
      "staff",
      "non-staff",
      "client",
    ], // All users can submit feedback, HO Marketing can review
    countKey: "feedback",
  },
  {
    label: "User Management",
    href: "/dashboard/admin/users",
    icon: Users,
    roles: ["admin"],
  },
  {
    label: "Role Management",
    href: "/dashboard/admin/roles",
    icon: Settings,
    roles: ["admin"],
  },
  {
    label: "Lookup Data",
    href: "/dashboard/admin/lookup",
    icon: Database,
    roles: ["admin"],
  },
  {
    label: "System Settings",
    href: "/dashboard/admin/settings",
    icon: Settings,
    roles: ["admin"],
  },
  {
    label: "Email Logs",
    href: "/dashboard/admin/email-logs",
    icon: Mail,
    roles: ["admin"],
  },
  {
    label: "Import/Export",
    href: "/dashboard/admin/import-export",
    icon: Database,
    roles: ["admin"],
  },
]

const createCountKey = (label: string) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")

const baseCounts: Record<string, number> = navItems.reduce(
  (acc, item) => {
    const key = item.countKey ?? createCountKey(item.label)
    if (key) {
      acc[key] = 0
    }
    return acc
  },
  {} as Record<string, number>,
)

const getRoleTheme = (role: string) => {
  if (role === "admin") {
    return {
      bg: "bg-purple-900",
      text: "text-purple-50",
      accent: "bg-purple-800",
      hover: "hover:bg-purple-800/50",
      active: "bg-purple-700",
      border: "border-purple-700/30",
    }
  }
  if (role === "director") {
    return {
      bg: "bg-blue-900",
      text: "text-blue-50",
      accent: "bg-blue-800",
      hover: "hover:bg-blue-800/50",
      active: "bg-blue-700",
      border: "border-blue-700/30",
    }
  }
  if (role === "hod") {
    return {
      bg: "bg-indigo-900",
      text: "text-indigo-50",
      accent: "bg-indigo-800",
      hover: "hover:bg-indigo-800/50",
      active: "bg-indigo-700",
      border: "border-indigo-700/30",
    }
  }
  if (role.includes("marketing")) {
    return {
      bg: "bg-orange-900",
      text: "text-orange-50",
      accent: "bg-orange-800",
      hover: "hover:bg-orange-800/50",
      active: "bg-orange-700",
      border: "border-orange-700/30",
    }
  }
  if (role.includes("accounts")) {
    return {
      bg: "bg-pink-900",
      text: "text-pink-50",
      accent: "bg-pink-800",
      hover: "hover:bg-pink-800/50",
      active: "bg-pink-700",
      border: "border-pink-700/30",
    }
  }
  if (role === "staff") {
    return {
      bg: "bg-slate-800",
      text: "text-slate-50",
      accent: "bg-slate-700",
      hover: "hover:bg-slate-700/50",
      active: "bg-slate-600",
      border: "border-slate-600/30",
    }
  }
  // non-staff/client
  return {
    bg: "bg-teal-900",
    text: "text-teal-50",
    accent: "bg-teal-800",
    hover: "hover:bg-teal-800/50",
    active: "bg-teal-700",
    border: "border-teal-700/30",
  }
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, initialLoadComplete, signOut } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [counts, setCounts] = useState<Record<string, number>>(() => ({ ...baseCounts }))
  const [notifications, setNotifications] = useState<any[]>([])
  const [showNotificationModal, setShowNotificationModal] = useState(false)
  const [flashNotification, setFlashNotification] = useState<FlashNotification | null>(null)
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0)
  const router = useRouter()
  const pathname = usePathname()

  // ALL HOOKS MUST BE CALLED BEFORE ANY CONDITIONAL RETURNS
  // Memoize normalized role to prevent recalculation on every render
  const normalizedRole = useMemo(() => normalizeRoleName(user?.role_name), [user?.role_name])

  // Memoize filtered navigation items to prevent recalculating on every render
  const filteredNavItems = useMemo(() => {
    if (!user) return []

    let items = navItems.filter((item) => item.roles.includes(normalizedRole))

    // ✅ FIX: Check is_active for ALL users (not just non-staff)
    // Inactive users should have extremely limited access
    if (!user.is_active) {
      // For any inactive user: redirect to activation pending page or show minimal menu
      // This should not happen due to middleware/login blocks, but added as extra security layer
      items = items.filter(
        (item) => item.label === "Dashboard", // Only allow dashboard to show activation message
      )
    }

    // ✅ FIX: Non-staff users should ONLY see Dashboard, Pest Requests, and Feedback
    if (normalizedRole === "non-staff") {
      items = items.filter(
        (item) => item.label === "Dashboard" || item.label === "Pest Requests" || item.label === "Feedback",
      )
      console.log(
        "[Dashboard Layout] Non-staff user - Filtered to:",
        items.map((i) => i.label),
      )
    }

    // Hide regional approval items for head office HODs
    if (normalizedRole === "hod" && user.location_type === "head-office") {
      items = items.filter(
        (item) => !["Regional HOD Approvals", "Regional HOD Estimate Approvals"].includes(item.label),
      )
    }

    return items
  }, [normalizedRole, user?.is_active, user?.location_type, user])

  // Memoize theme calculation based on user role
  const theme = useMemo(() => {
    return getRoleTheme(normalizedRole)
  }, [normalizedRole])

  // Memoize initials calculation
  const initials = useMemo(() => {
    return (
      user?.full_name
        ?.split(" ")
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2) || "U"
    )
  }, [user?.full_name])

  const handleSignOut = useCallback(async () => {
    console.log("[v0] Logout button clicked")
    await signOut()
  }, [signOut])

  const toggleSidebar = useCallback(() => setSidebarOpen((prev) => !prev), [])
  const toggleCollapsed = useCallback(() => setCollapsed((prev) => !prev), [])

  // Fetch completion notifications on mount
  // Fetch completion notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      if (!user || loading) return

      try {
        const response = await fetch("/api/notifications/completion")
        const data = await response.json()

        if (data.success && data.notifications && data.notifications.length > 0) {
          console.log(`[Dashboard] Found ${data.notifications.length} completion notifications`)
          setNotifications(data.notifications)
          setShowNotificationModal(true)
        }
      } catch (error) {
        console.error("[Dashboard] Error fetching notifications:", error)
      }
    }

    fetchNotifications()
  }, [user, loading])

  // Fetch flash notifications (unread only on login)
  useEffect(() => {
    const fetchFlashNotifications = async () => {
      if (!user || loading) return

      try {
        const response = await fetch("/api/notifications?unreadOnly=true&limit=1")
        const data = await response.json()

        if (data.success) {
          setUnreadNotificationCount(data.unreadCount)

          // Show the latest unread notification as a flash modal
          if (data.notifications && data.notifications.length > 0) {
            const latest = data.notifications[0]
            setFlashNotification({
              id: latest.id,
              type: latest.type,
              title: latest.title,
              message: latest.message,
              emoji: latest.emoji,
              timestamp: new Date(latest.created_at),
              actionLabel: latest.action_label,
              actionUrl: latest.action_url,
            })
          }
        }
      } catch (error) {
        console.error("[Dashboard] Error fetching flash notifications:", error)
      }
    }

    fetchFlashNotifications()

    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchFlashNotifications, 30000)
    return () => clearInterval(interval)
  }, [user, loading])

  // Handle notification modal close
  const handleCloseNotifications = useCallback(async () => {
    setShowNotificationModal(false)

    // Mark notifications as viewed
    if (notifications.length > 0) {
      try {
        await fetch("/api/notifications/completion", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            notificationIds: notifications.map((n) => n.id),
          }),
        })
        console.log(`[Dashboard] Marked ${notifications.length} notifications as viewed`)
      } catch (error) {
        console.error("[Dashboard] Error marking notifications as viewed:", error)
      }
    }

    setNotifications([])
  }, [notifications])

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 transform transition-all duration-200 ease-in-out lg:relative lg:translate-x-0",
          collapsed ? "w-16" : "w-64",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
          theme.bg,
          theme.text,
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className={cn("flex h-16 items-center border-b px-6 relative", theme.border, collapsed && "justify-center px-2")}>
            {!collapsed ? (
              <>
                <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg overflow-hidden bg-amber-50 dark:bg-amber-950", theme.active)}>
                  <span className="text-2xl" title="Cocoa Pod">🍫</span>
                </div>
                <div className="ml-3 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h1 className="text-sm font-bold leading-tight">QCC Tracker</h1>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={cn("hidden lg:flex h-5 w-5", theme.hover)}
                      onClick={() => setCollapsed(!collapsed)}
                      title="Collapse sidebar"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <p className="text-xs opacity-70">Marketing & Accounts</p>
                </div>
              </>
            ) : (
              <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg overflow-hidden bg-amber-50 dark:bg-amber-950 relative", theme.active)} title="QCC Tracker">
                <span className="text-xl">🍫</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn("hidden lg:flex h-5 w-5 absolute -right-8", theme.hover)}
                  onClick={() => setCollapsed(false)}
                  title="Expand sidebar"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              className={cn("lg:hidden", theme.hover)}
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 overflow-y-auto p-4">
            {filteredNavItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
              const countKey = item.countKey ?? createCountKey(item.label)
              const count = counts[countKey] ?? 0

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors relative",
                    collapsed && "justify-center px-2",
                    isActive ? theme.active : cn("opacity-80", theme.hover),
                  )}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="h-5 w-5 flex-shrink-0" />
                  {!collapsed && (
                    <>
                      <span className="flex-1">{item.label}</span>
                      {count > 0 && (
                        <Badge variant="destructive" className="h-5 min-w-5 px-1 text-xs">
                          {count > 99 ? "99+" : count}
                        </Badge>
                      )}
                    </>
                  )}
                  {collapsed && count > 0 && (
                    <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-destructive" />
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Self-Service Link - Not for non-staff or client roles */}
          {user && user.role_name !== "non-staff" && user.role_name !== "client" && (
            <div className={cn("border-t px-4 py-3", theme.border)}>
              {!collapsed ? (
                <a
                  href="https://request.qccapps.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    "opacity-80",
                    theme.hover,
                  )}
                >
                  <ExternalLink className="h-5 w-5 flex-shrink-0" />
                  <span className="flex-1">Self Service</span>
                </a>
              ) : (
                <a
                  href="https://request.qccapps.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "flex items-center justify-center rounded-lg px-2 py-2.5 transition-colors",
                    "opacity-80",
                    theme.hover,
                  )}
                  title="Self Service"
                >
                  <ExternalLink className="h-5 w-5" />
                </a>
              )}
            </div>
          )}

          {/* Help Console */}
          <div className={cn("border-t px-4 py-3", theme.border)}>
            {!collapsed ? (
              <button
                onClick={() => {
                  // This will open help console - implement your help system here
                  window.open("/help", "_blank")
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  "opacity-80",
                  theme.hover,
                )}
              >
                <HelpCircle className="h-5 w-5 flex-shrink-0" />
                <span className="flex-1">Help & Support</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  window.open("/help", "_blank")
                }}
                className={cn(
                  "flex w-full items-center justify-center rounded-lg px-2 py-2.5 transition-colors",
                  "opacity-80",
                  theme.hover,
                )}
                title="Help & Support"
              >
                <HelpCircle className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* User Info */}
          {!collapsed && (
            <div className={cn("border-t p-4", theme.border)}>
              <div className={cn("flex items-center gap-3 rounded-lg p-3", theme.accent)}>
                <Avatar className="h-10 w-10">
                  <AvatarFallback className={theme.active}>{initials}</AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden">
                  <p className="truncate text-sm font-medium">{user?.full_name}</p>
                  <p className="truncate text-xs opacity-70">{user?.role_display_name}</p>
                </div>
              </div>
            </div>
          )}
          {collapsed && (
            <div className={cn("border-t p-2", theme.border)}>
              <Avatar className="h-10 w-10 mx-auto">
                <AvatarFallback className={theme.active}>{initials}</AvatarFallback>
              </Avatar>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex h-16 items-center justify-between border-b bg-accent/10 px-4 lg:px-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-5 w-5" />
            </Button>
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {navItems.find((item) => pathname.startsWith(item.href))?.label || "Dashboard"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Notification Bell */}
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={async () => {
                // Fetch all notifications and show in a list view
                try {
                  const response = await fetch("/api/notifications?unreadOnly=true")
                  const data = await response.json()
                  if (data.success && data.notifications.length > 0) {
                    setFlashNotification({
                      id: data.notifications[0].id,
                      type: data.notifications[0].type,
                      title: data.notifications[0].title,
                      message: data.notifications[0].message,
                      emoji: data.notifications[0].emoji,
                      timestamp: new Date(data.notifications[0].created_at),
                      actionLabel: data.notifications[0].action_label,
                      actionUrl: data.notifications[0].action_url,
                    })
                  }
                } catch (error) {
                  console.error("Error fetching notifications:", error)
                }
              }}
            >
              <Bell className="h-5 w-5" />
              {unreadNotificationCount > 0 && (
                <Badge variant="destructive" className="absolute -right-1 -top-1 h-5 min-w-5 px-1 text-[10px]">
                  {unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
                </Badge>
              )}
            </Button>

            <DropdownMenu key="user-menu">
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2" suppressHydrationWarning>
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-xs text-primary-foreground">{initials}</AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline">{user?.full_name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div>
                    <p className="font-medium">{user?.full_name}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/profile">
                    <Settings className="mr-2 h-4 w-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Completion Notification Modal */}
      <CompletionNotificationModal
        isOpen={showNotificationModal}
        onClose={handleCloseNotifications}
        notifications={notifications}
      />

      {/* Flash Notification Modal */}
      <FlashNotificationModal
        notification={flashNotification}
        onClose={async () => {
          if (flashNotification) {
            // Mark as read
            try {
              await fetch("/api/notifications", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  notificationIds: [flashNotification.id],
                  markAsRead: true,
                }),
              })
              setUnreadNotificationCount((prev) => Math.max(0, prev - 1))
            } catch (error) {
              console.error("Error marking notification as read:", error)
            }
          }
          setFlashNotification(null)
        }}
        onAction={() => {
          if (flashNotification?.actionUrl) {
            router.push(flashNotification.actionUrl)
          }
        }}
        autoClose={true}
        autoCloseDelay={8000}
      />
    </div>
  )
}
