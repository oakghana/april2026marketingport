"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle2, XCircle, Loader2 } from "lucide-react"
import { setupTestUsers } from "@/app/actions/setup-test-users"

export default function SetupUsersPage() {
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<any>(null)

  const handleSetup = async () => {
    setLoading(true)
    setResults(null)

    try {
      const response = await setupTestUsers()
      setResults(response)
    } catch (error) {
      setResults({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto py-10 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Setup Test Users</CardTitle>
          <CardDescription>Create test users with authentication and profiles</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <h3 className="font-semibold">Test Users:</h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>ohemengappiah@qccgh.com (password: ghana) - Administrator</li>
              <li>yp@gmail.com (password: password) - Marketing Regional</li>
            </ul>
          </div>

          <Button onClick={handleSetup} disabled={loading} className="w-full">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {loading ? "Setting up users..." : "Setup Test Users"}
          </Button>

          {results && (
            <div className="space-y-2">
              {results.success ? (
                <>
                  <Alert>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertDescription>Test users setup completed!</AlertDescription>
                  </Alert>
                  {results.results?.map((result: any, index: number) => (
                    <Alert key={index} variant={result.success ? "default" : "destructive"}>
                      {result.success ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      <AlertDescription>
                        <strong>{result.email}</strong>: {result.message || result.error || "Success"}
                      </AlertDescription>
                    </Alert>
                  ))}
                </>
              ) : (
                <Alert variant="destructive">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription>{results.error}</AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
