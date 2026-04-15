"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle2, XCircle, Loader2, AlertCircle } from "lucide-react"

export default function SetupPage() {
  const [status, setStatus] = useState<{
    tablesCreated: boolean | null
    rlsApplied: boolean | null
    usersCreated: boolean | null
  }>({
    tablesCreated: null,
    rlsApplied: null,
    usersCreated: null,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const runCompleteSetup = async () => {
    setLoading(true)
    setError(null)

    try {
      // Run the complete setup
      const response = await fetch("/api/setup/complete", {
        method: "POST",
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Setup failed")
      }

      setStatus(data.status)
      setSuccess(true)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const StatusIcon = ({ status }: { status: boolean | null }) => {
    if (status === null) return <AlertCircle className="h-5 w-5 text-muted-foreground" />
    if (status === true) return <CheckCircle2 className="h-5 w-5 text-green-600" />
    return <XCircle className="h-5 w-5 text-red-600" />
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-2xl">QCC Marketing App Setup</CardTitle>
          <CardDescription>Complete the initial setup to start using the application</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Setup Status */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <StatusIcon status={status.tablesCreated} />
              <span className="text-sm">Database tables and schema</span>
            </div>
            <div className="flex items-center gap-3">
              <StatusIcon status={status.rlsApplied} />
              <span className="text-sm">Row Level Security policies</span>
            </div>
            <div className="flex items-center gap-3">
              <StatusIcon status={status.usersCreated} />
              <span className="text-sm">Test users and authentication</span>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Success Message */}
          {success && (
            <Alert className="border-green-600 bg-green-50">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-900">
                Setup completed successfully! You can now log in with:
                <ul className="mt-2 space-y-1 list-disc list-inside">
                  <li>
                    <strong>Admin:</strong> ohemengappiah@qccgh.com / ghana
                  </li>
                  <li>
                    <strong>Test User:</strong> yp@gmail.com / password
                  </li>
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {/* Setup Button */}
          <Button onClick={runCompleteSetup} disabled={loading || success} className="w-full" size="lg">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {success ? "Setup Complete" : "Run Complete Setup"}
          </Button>

          {success && (
            <Button onClick={() => (window.location.href = "/")} variant="outline" className="w-full" size="lg">
              Go to Login Page
            </Button>
          )}

          {/* Instructions */}
          <div className="text-sm text-muted-foreground space-y-2 pt-4 border-t">
            <p className="font-medium">What this setup does:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Creates all database tables (users, requests, invoices, etc.)</li>
              <li>Sets up Row Level Security policies for data access</li>
              <li>Creates initial lookup data (roles, departments, locations)</li>
              <li>Creates test users with Supabase authentication</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
