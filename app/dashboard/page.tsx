"use client"

import { useMemo, lazy, Suspense } from "react"
import { useAuth } from "@/lib/auth-context"
import { normalizeRoleName } from "@/lib/roles"

const AdminDashboard = lazy(() =>
  import("@/components/dashboards/admin-dashboard").then((m) => ({ default: m.AdminDashboard })),
)
const DirectorDashboard = lazy(() =>
  import("@/components/dashboards/director-dashboard").then((m) => ({ default: m.DirectorDashboard })),
)
const HODDashboard = lazy(() =>
  import("@/components/dashboards/hod-dashboard").then((m) => ({ default: m.HODDashboard })),
)
const EnhancedMarketingDashboard = lazy(() =>
  import("@/components/dashboards/enhanced-marketing-dashboard").then((m) => ({
    default: m.EnhancedMarketingDashboard,
  })),
)
const AccountsDashboard = lazy(() =>
  import("@/components/dashboards/accounts-dashboard").then((m) => ({ default: m.AccountsDashboard })),
)
const StaffDashboard = lazy(() =>
  import("@/components/dashboards/staff-dashboard").then((m) => ({ default: m.StaffDashboard })),
)
const ClientDashboard = lazy(() =>
  import("@/components/dashboards/client-dashboard").then((m) => ({ default: m.ClientDashboard })),
)
const VisitorDashboard = lazy(() =>
  import("@/components/dashboards/visitor-dashboard").then((m) => ({ default: m.VisitorDashboard })),
)

const DashboardLoader = () => (
  <div className="flex items-center justify-center h-96">
    <div className="text-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
      <p className="text-muted-foreground">Loading dashboard...</p>
    </div>
  </div>
)

export default function DashboardPage() {
  const { user, loading } = useAuth()

  // Memoize the normalized role to avoid recalculation on every render
  const normalizedRole = useMemo(() => (user ? normalizeRoleName(user.role_name) : null), [user])

  const dashboardComponent = useMemo(() => {
    if (!user) return null
    if (!user.is_active) return <VisitorDashboard />

    switch (normalizedRole) {
      case "admin":
        return <AdminDashboard />
      case "director":
        return <DirectorDashboard />
      case "hod":
      case "regional-manager":
        return <HODDashboard user={user} />
      case "marketing-head":
      case "marketing-head-office":
      case "marketing-staff":
      case "regional-marketing":
      case "marketing-staff-ho":
        return <EnhancedMarketingDashboard user={user} />
      case "accounts":
      case "regional-accounts":
      case "accounts-head-office":
        return <AccountsDashboard user={user} />
      case "staff":
        return <StaffDashboard user={user} />
      case "non-staff":
      case "client":
        return <ClientDashboard />
      default:
        return <StaffDashboard user={user} />
    }
  }, [user, normalizedRole])

  if (loading) {
    return <DashboardLoader />
  }

  if (!user) {
    return null
  }

  return <Suspense fallback={<DashboardLoader />}>{dashboardComponent}</Suspense>
}
