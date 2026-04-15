"use client"

import { type ReactNode, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import {
  LayoutDashboard,
  FileText,
  CheckSquare,
  CreditCard,
  Mail,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  User,
  Bell,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Users,
  Shield,
  Database,
  Upload,
  HelpCircle,
  Plane,
  HotelIcon,
  Calendar,
  Bug,
  Receipt,
  UserCheck,
  Percent,
  ExternalLink,
} from "lucide-react"
import { cn } from "@/lib/utils"
import Link from "next/link"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import Image from "next/image"

interface DashboardLayoutProps {
  children: ReactNode
  userRole: string
}

const roleLabels: Record<string, string> = {
  admin: "Administrator",
  director: "Director",
  hod: "Head of Department",
  "marketing-head": "Marketing Head",
  marketing: "Marketing Team",
  accounts: "Accounts",
  staff: "Staff",
  client: "Client",
}

const getNavigationForRole = (role: string) => {
  const marketingLocation = typeof window !== "undefined" ? localStorage.getItem("mockUserLocation") : null

  // Admin navigation - focused on system administration
  if (role === "admin") {
    return [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: Users, label: "User Management", href: "/dashboard/admin/users" },
      { icon: Shield, label: "Role Management", href: "/dashboard/admin/roles" },
      { icon: Database, label: "Lookup Data", href: "/dashboard/admin/lookup" },
      { icon: Upload, label: "Import/Export", href: "/dashboard/admin/import-export" },
      { icon: Settings, label: "System Settings", href: "/dashboard/admin/settings" },
      { icon: HelpCircle, label: "Help Console", href: "/dashboard/help" },
    ]
  }

  if (role === "client") {
    return [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: Bug, label: "Pest Request", href: "/dashboard/pest-requests" },
      { icon: HelpCircle, label: "Help Console", href: "/dashboard/help" },
    ]
  }

  // Staff navigation - removed business cards, added my requests and help
  if (role === "staff") {
    return [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: FileText, label: "My Requests", href: "/dashboard/my-requests" },
      { icon: HelpCircle, label: "Help Console", href: "/dashboard/help" },
    ]
  }

  // Accounts navigation - no request service
  if (role === "accounts") {
    return [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: FileText, label: "Raise Invoice", href: "/dashboard/invoices/raise" },
      { icon: Receipt, label: "All Invoices", href: "/dashboard/invoices/all" },
      { icon: DollarSign, label: "All Payments", href: "/dashboard/payments" },
      { icon: CreditCard, label: "Payment Summary", href: "/dashboard/payments/summary" },
      { icon: Mail, label: "Payment Reminders", href: "/dashboard/payments/reminders" },
      { icon: HelpCircle, label: "Help Console", href: "/dashboard/help" },
    ]
  }

  if (role === "marketing" && marketingLocation === "regional") {
    return [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: Calendar, label: "Meetings", href: "/dashboard/marketing/meetings" },
      { icon: Bug, label: "Pests", href: "/dashboard/requests/new?type=pest-control" },
      { icon: Plane, label: "Flights", href: "/dashboard/marketing/flights" },
      { icon: Receipt, label: "Estimates", href: "/dashboard/estimates" },
    ]
  }

  // Marketing Head Office Head - extra approval and director request pages
  if (role === "marketing-head") {
    return [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: Calendar, label: "Meetings", href: "/dashboard/requests/new?type=meeting" },
      { icon: Bug, label: "Pests", href: "/dashboard/requests/new?type=pest-control" },
      { icon: Plane, label: "Flights", href: "/dashboard/requests/new?type=flight" },
      { icon: Receipt, label: "Estimates", href: "/dashboard/estimates" },
      { icon: HotelIcon, label: "Hotel", href: "/dashboard/requests/new?type=hotel" },
      { icon: UserCheck, label: "Approval Queue", href: "/dashboard/marketing/approvals" },
      { icon: Percent, label: "% Increase Requests", href: "/dashboard/marketing/increase-requests" },
      { icon: CheckSquare, label: "Director Requests", href: "/dashboard/marketing/director-requests" },
      { icon: Mail, label: "Communications", href: "/dashboard/communications" },
      { icon: HelpCircle, label: "Help Console", href: "/dashboard/help" },
    ]
  }

  // Regional Marketing Head - with approval queue and all regional marketing staff links
  if (role === "regional-marketing-head") {
    return [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: CheckSquare, label: "Pending Approvals", href: "/dashboard/regional-marketing-approvals" },
      { icon: Calendar, label: "Meetings", href: "/dashboard/marketing/meetings" },
      { icon: Bug, label: "Pests", href: "/dashboard/requests/new?type=pest-control" },
      { icon: Plane, label: "Flights", href: "/dashboard/marketing/flights" },
      { icon: Receipt, label: "Estimates", href: "/dashboard/estimates" },
      { icon: HotelIcon, label: "Hotel", href: "/dashboard/requests/new?type=hotel" },
      { icon: Mail, label: "Communications", href: "/dashboard/communications" },
      { icon: HelpCircle, label: "Help Console", href: "/dashboard/help" },
    ]
  }

  if (role === "marketing" && marketingLocation === "head_office") {
    return [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: Calendar, label: "Meetings", href: "/dashboard/marketing/meetings" },
      { icon: Bug, label: "Pests", href: "/dashboard/requests/new?type=pest-control" },
      { icon: Plane, label: "Flights", href: "/dashboard/marketing/flights" },
      { icon: Receipt, label: "Estimates", href: "/dashboard/estimates" },
      { icon: HotelIcon, label: "Hotel", href: "/dashboard/requests/new?type=hotel" },
      { icon: Mail, label: "Communications", href: "/dashboard/communications" },
      { icon: HelpCircle, label: "Help Console", href: "/dashboard/help" },
    ]
  }

  // Director and HOD navigation
  if (role === "director" || role === "hod") {
    return [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: CheckSquare, label: "Approvals", href: "/dashboard/approvals" },
      { icon: FileText, label: "Requests", href: "/dashboard/requests" },
      { icon: BarChart3, label: "Reports", href: "/dashboard/reports" },
      { icon: HelpCircle, label: "Help Console", href: "/dashboard/help" },
    ]
  }

  // Default fallback
  return [
    { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { icon: HelpCircle, label: "Help Console", href: "/dashboard/help" },
  ]
}

export function DashboardLayout({ children, userRole }: DashboardLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const router = useRouter()

  const handleLogout = () => {
    localStorage.removeItem("mockUserRole")
    localStorage.removeItem("mockUserLocation")
    router.push("/")
  }

  const navigationItems = getNavigationForRole(userRole)

  const userInitials = roleLabels[userRole]
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()

  const Sidebar = ({ mobile = false }: { mobile?: boolean }) => (
    <div
      className={cn(
        "flex h-full flex-col",
        mobile ? "w-full" : sidebarCollapsed ? "w-20" : "w-64",
        "border-r bg-muted/30 transition-all duration-300",
      )}
    >
      <div className="flex h-16 items-center gap-3 border-b px-4">
        <div className="relative h-10 w-10 flex-shrink-0">
          <Image src="/images/cocobod-logo.png" alt="COCOBOD Logo" fill className="object-contain" />
        </div>
        {!sidebarCollapsed && (
          <div className="flex-1 min-w-0">
            <h1 className="text-sm font-bold text-foreground truncate">QCC Tracker</h1>
            <p className="text-xs text-muted-foreground truncate">Marketing & Accounts</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-3">
        {navigationItems.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => mobile && setMobileMenuOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                sidebarCollapsed && !mobile && "justify-center",
              )}
              title={sidebarCollapsed ? item.label : undefined}
            >
              <Icon className="h-5 w-5 flex-shrink-0" />
              {(!sidebarCollapsed || mobile) && <span>{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Self-Service Link - Not for non-staff and client roles */}
      {userRole !== "non-staff" && userRole !== "client" && (
        <div className="border-t px-3 py-2">
          {!sidebarCollapsed || mobile ? (
            <a
              href="https://request.qccapps.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <ExternalLink className="h-5 w-5 flex-shrink-0" />
              <span>Self Service</span>
            </a>
          ) : (
            <a
              href="https://request.qccapps.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              title="Self Service"
            >
              <ExternalLink className="h-5 w-5" />
            </a>
          )}
        </div>
      )}

      {/* Help Console */}
      <div className="border-t px-3 py-2">
        {!sidebarCollapsed || mobile ? (
          <button
            onClick={() => window.open("/help", "_blank")}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <HelpCircle className="h-5 w-5 flex-shrink-0" />
            <span>Help & Support</span>
          </button>
        ) : (
          <button
            onClick={() => window.open("/help", "_blank")}
            className="flex w-full items-center justify-center rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            title="Help & Support"
          >
            <HelpCircle className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* User Info */}
      {!sidebarCollapsed && (
        <div className="border-t p-4">
          <div className="flex items-center gap-3 rounded-lg bg-accent/50 p-3">
            <Avatar className="h-10 w-10 flex-shrink-0">
              <AvatarFallback className="bg-primary text-primary-foreground">{userInitials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{roleLabels[userRole]}</p>
              <p className="text-xs text-muted-foreground">Active Session</p>
            </div>
          </div>
        </div>
      )}

      {!mobile && (
        <div className="border-t p-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full justify-center"
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>
      )}
    </div>
  )

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block">
        <Sidebar />
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex h-16 items-center justify-between border-b bg-card px-6">
          <div className="flex items-center gap-4">
            {/* Mobile Menu */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild className="lg:hidden">
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <Sidebar mobile />
              </SheetContent>
            </Sheet>

            <div>
              <h2 className="text-lg font-semibold text-foreground">Dashboard</h2>
              <p className="text-sm text-muted-foreground">Welcome back, {roleLabels[userRole]}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notifications */}
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              <Badge className="absolute -right-1 -top-1 h-5 w-5 rounded-full p-0 text-xs">3</Badge>
            </Button>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline text-sm">{roleLabels[userRole]}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/profile" className="cursor-pointer">
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  )
}
