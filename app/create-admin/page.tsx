"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle2, XCircle, Loader2, Building2, AlertTriangle, ExternalLink } from "lucide-react"

export default function CreateAdminPage() {
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(true)
  const [dbReady, setDbReady] = useState(false)
  const [results, setResults] = useState<any>(null)

  useEffect(() => {
    checkDatabaseStatus()
  }, [])

  const checkDatabaseStatus = async () => {
    setChecking(true)
    try {
      const response = await fetch("/api/create-admin/check")
      const data = await response.json()
      setDbReady(data.ready)
    } catch (error) {
      setDbReady(false)
    } finally {
      setChecking(false)
    }
  }

  const createAdmins = async () => {
    setLoading(true)
    setResults(null)

    try {
      const response = await fetch("/api/create-admin", {
        method: "POST",
      })

      const data = await response.json()
      setResults(data)
    } catch (error) {
      setResults({
        success: false,
        error: error instanceof Error ? error.message : "Failed to create admin accounts",
      })
    } finally {
      setLoading(false)
    }
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl">
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center space-y-4">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-amber-600" />
              <p className="text-muted-foreground">Checking database status...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-amber-500 rounded-full flex items-center justify-center">
              <Building2 className="w-8 h-8 text-white" />
            </div>
          </div>
          <CardTitle className="text-2xl">Create Admin Accounts</CardTitle>
          <CardDescription>
            {dbReady
              ? "Click the button below to create test admin accounts for the QCC Marketing App"
              : "Database setup required before creating admin accounts"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {!dbReady && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>Database Not Set Up</strong>
                <p className="mt-2">Please complete these steps first:</p>
                <ol className="mt-2 space-y-2 list-decimal list-inside">
                  <li>
                    Open your{" "}
                    <a
                      href="https://supabase.com/dashboard"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline inline-flex items-center gap-1"
                    >
                      Supabase Dashboard
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                  <li>Go to the SQL Editor</li>
                  <li>Copy and paste the contents of scripts/99-complete-setup.sql</li>
                  <li>Run the script</li>
                  <li>Return here and refresh the page</li>
                </ol>
              </AlertDescription>
            </Alert>
          )}

          {dbReady && (
            <>
              <Alert>
                <AlertDescription>
                  <strong>This will create the following accounts:</strong>
                  <ul className="mt-2 space-y-1 list-disc list-inside">
                    <li>
                      <strong>Admin:</strong> ohemengappiah@qccgh.com / ghana
                    </li>
                    <li>
                      <strong>Marketing:</strong> yp@gmail.com / password
                    </li>
                  </ul>
                </AlertDescription>
              </Alert>

              <Button onClick={createAdmins} disabled={loading} className="w-full" size="lg">
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Accounts...
                  </>
                ) : (
                  "Create Admin Accounts"
                )}
              </Button>
            </>
          )}

          {results && (
            <div className="space-y-3">
              {results.success ? (
                <Alert className="border-green-200 bg-green-50">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    <strong>Success!</strong> Admin accounts created successfully.
                    {results.results && (
                      <ul className="mt-2 space-y-1">
                        {results.results.map((result: any, index: number) => (
                          <li key={index} className="text-sm">
                            {result.email}: {result.success ? "✓ Created" : `✗ ${result.error}`}
                          </li>
                        ))}
                      </ul>
                    )}
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert variant="destructive">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Error:</strong> {results.error}
                  </AlertDescription>
                </Alert>
              )}

              {results.success && (
                <div className="text-center">
                  <Button asChild variant="outline">
                    <a href="/">Go to Login Page</a>
                  </Button>
                </div>
              )}
            </div>
          )}

          {!dbReady && (
            <Button onClick={checkDatabaseStatus} variant="outline" className="w-full bg-transparent">
              Refresh Status
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
