"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle2, AlertTriangle, Loader2, RefreshCw } from "lucide-react"

export default function SyncWorkflowStatusPage() {
  const [syncing, setSyncing] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSync = async () => {
    setSyncing(true)
    setError(null)
    setResult(null)

    try {
      const response = await fetch("/api/admin/sync-workflow-status", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        }
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Failed to sync workflow status")
      } else {
        setResult(data)
      }
    } catch (err: any) {
      setError(err.message || "An error occurred while syncing")
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="container mx-auto py-8 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Sync Workflow Status
          </CardTitle>
          <CardDescription>
            Synchronize pest request workflow status with actual invoice and payment states.
            This fixes requests that show old status even though they've been invoiced or paid.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <h3 className="font-semibold">What this does:</h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>Checks all pest requests in the system</li>
              <li>Compares their current status with actual invoice/payment state</li>
              <li>Updates requests with paid invoices to "Payment Completed"</li>
              <li>Updates requests with partial payments to "Partial Payment"</li>
              <li>Updates requests with generated invoices to "Invoice Generated"</li>
              <li>Records all changes in workflow history</li>
            </ul>
          </div>

          <Button
            onClick={handleSync}
            disabled={syncing}
            size="lg"
            className="w-full"
          >
            {syncing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Syncing...
              </>
            ) : (
              <>
                <RefreshCw className="mr-2 h-4 w-4" />
                Sync Workflow Status
              </>
            )}
          </Button>

          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {result && (
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-2">
                  <p className="font-semibold">{result.message}</p>
                  {result.updates && result.updates.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm font-medium mb-2">Updated Requests:</p>
                      <div className="space-y-1 text-sm">
                        {result.updates.map((update: any, index: number) => (
                          <div key={index} className="flex items-center gap-2 p-2 bg-background rounded">
                            <span className="font-mono text-xs">{update.request_id}</span>
                            <span className="text-muted-foreground">→</span>
                            <span className="text-red-500">{update.old_status}</span>
                            <span className="text-muted-foreground">→</span>
                            <span className="text-green-500">{update.new_status}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {result.updated_count === 0 && (
                    <p className="text-sm text-muted-foreground mt-2">
                      All pest requests are already in sync with their actual workflow state.
                    </p>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
