"use client"

import { useAuth } from "@/lib/auth-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Clock } from "lucide-react"

export function VisitorDashboard() {
  const { user } = useAuth()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Welcome, {user?.full_name}</h1>
        <p className="text-muted-foreground mt-2">Your account is pending admin activation</p>
      </div>

      <Alert className="border-amber-200 bg-amber-50">
        <Clock className="h-4 w-4 text-amber-600" />
        <AlertTitle className="text-amber-900">Account Pending Activation</AlertTitle>
        <AlertDescription className="text-amber-800">
          Your {user?.user_type === "staff" ? "staff" : "external"} account has been created successfully. Our
          administrators are reviewing your application. You will receive an email notification when your account has
          been activated.
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Your Account Details</CardTitle>
            <CardDescription>Information submitted at registration</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Full Name</p>
              <p className="text-foreground font-semibold">{user?.full_name}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Email</p>
              <p className="text-foreground font-semibold">{user?.email}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Account Type</p>
              <p className="text-foreground font-semibold capitalize">
                {user?.user_type === "staff" ? "Staff Member" : "External User"}
              </p>
            </div>
            {user?.user_type === "staff" && user?.department_name && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Department</p>
                <p className="text-foreground font-semibold">{user.department_name}</p>
              </div>
            )}
            {user?.location_name && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Location</p>
                <p className="text-foreground font-semibold">{user.location_name}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Next Steps</CardTitle>
            <CardDescription>What happens after activation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Once Your Account is Activated:</p>
              <ul className="space-y-2 text-sm">
                {user?.user_type === "staff" ? (
                  <>
                    <li className="flex items-start gap-2">
                      <span className="text-accent">•</span>
                      <span>Access to all staff features and dashboards</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-accent">•</span>
                      <span>Ability to submit and manage requests</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-accent">•</span>
                      <span>Full access to your department's tools</span>
                    </li>
                  </>
                ) : (
                  <>
                    <li className="flex items-start gap-2">
                      <span className="text-accent">•</span>
                      <span>Access to submit pest service requests</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-accent">•</span>
                      <span>Ability to view and track your requests</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-accent">•</span>
                      <span>Access to help and support resources</span>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Need Help?</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            If you have questions about your account status, please use the Help Center link in the sidebar to contact
            our support team.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
