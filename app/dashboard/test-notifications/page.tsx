"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Mail, MessageSquare, Send, CheckCircle2, XCircle, Loader2, AlertTriangle } from "lucide-react"

export default function TestNotificationsPage() {
  const [email, setEmail] = useState("ohemengappiah@gmail.com")
  const [phone, setPhone] = useState("+233208161477")
  const [testing, setTesting] = useState(false)
  const [results, setResults] = useState<any>(null)

  const runTest = async (testType: 'email' | 'sms' | 'both') => {
    setTesting(true)
    setResults(null)

    try {
      const response = await fetch('/api/admin/test-notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: testType === 'email' || testType === 'both' ? email : undefined,
          phone: testType === 'sms' || testType === 'both' ? phone : undefined,
          testType,
        }),
      })

      const data = await response.json()
      setResults(data)
    } catch (error: any) {
      setResults({
        success: false,
        error: error.message,
      })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="container mx-auto py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">📧 📱 Notification System Test</h1>
        <p className="text-muted-foreground">
          Test your SMTP (Email) and Twilio (SMS) configurations
        </p>
      </div>

      <div className="grid gap-6">
        {/* Configuration Card */}
        <Card>
          <CardHeader>
            <CardTitle>Test Configuration</CardTitle>
            <CardDescription>
              Enter the email and phone number to receive test messages
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="recipient@example.com"
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone Number (with country code)</Label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+233208161477"
              />
            </div>
          </CardContent>
        </Card>

        {/* Test Buttons */}
        <Card>
          <CardHeader>
            <CardTitle>Run Tests</CardTitle>
            <CardDescription>
              Choose which notification system to test
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={() => runTest('email')}
                disabled={testing || !email}
                className="flex-1 min-w-[150px]"
              >
                {testing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="mr-2 h-4 w-4" />
                )}
                Test Email (SMTP)
              </Button>

              <Button
                onClick={() => runTest('sms')}
                disabled={testing || !phone}
                className="flex-1 min-w-[150px]"
                variant="secondary"
              >
                {testing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <MessageSquare className="mr-2 h-4 w-4" />
                )}
                Test SMS (Twilio)
              </Button>

              <Button
                onClick={() => runTest('both')}
                disabled={testing || !email || !phone}
                className="flex-1 min-w-[150px]"
                variant="default"
              >
                {testing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Test Both
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        {results && (
          <Card>
            <CardHeader>
              <CardTitle>Test Results</CardTitle>
              <CardDescription>
                {new Date().toLocaleString()}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Overall Status */}
              <Alert variant={results.success ? "default" : "destructive"}>
                {results.success ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                <AlertTitle>
                  {results.success ? "Tests Passed ✅" : "Tests Failed ❌"}
                </AlertTitle>
                <AlertDescription>
                  {results.success
                    ? "Your notification system is working correctly!"
                    : "Some tests failed. Check the details below."}
                </AlertDescription>
              </Alert>

              {/* Email Results */}
              {results.results?.email && (
                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Mail className="h-5 w-5" />
                    <h3 className="font-semibold text-lg">Email Test (SMTP)</h3>
                    {results.results.email.success ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600 ml-auto" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600 ml-auto" />
                    )}
                  </div>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="font-medium">Status:</span>{" "}
                      <span className={results.results.email.success ? "text-green-600" : "text-red-600"}>
                        {results.results.email.message}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium">Details:</span>{" "}
                      <span className="text-muted-foreground">
                        {results.results.email.details}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* SMS Results */}
              {results.results?.sms && (
                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <MessageSquare className="h-5 w-5" />
                    <h3 className="font-semibold text-lg">SMS Test (Twilio)</h3>
                    {results.results.sms.success ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600 ml-auto" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600 ml-auto" />
                    )}
                  </div>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="font-medium">Status:</span>{" "}
                      <span className={results.results.sms.success ? "text-green-600" : "text-red-600"}>
                        {results.results.sms.message}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium">Details:</span>{" "}
                      <span className="text-muted-foreground">
                        {results.results.sms.details}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Error */}
              {results.error && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{results.error}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        )}

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>📖 Instructions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex gap-2">
              <div className="font-semibold min-w-[30px]">1.</div>
              <div>
                <strong>Configure Settings First:</strong> Go to System Settings and configure your SMTP (Email) and Twilio (SMS) credentials.
              </div>
            </div>
            <div className="flex gap-2">
              <div className="font-semibold min-w-[30px]">2.</div>
              <div>
                <strong>Enter Test Recipients:</strong> Use the form above to enter the email address and phone number where you want to receive test messages.
              </div>
            </div>
            <div className="flex gap-2">
              <div className="font-semibold min-w-[30px]">3.</div>
              <div>
                <strong>Run Tests:</strong> Click one of the test buttons to send test messages. You can test email only, SMS only, or both at once.
              </div>
            </div>
            <div className="flex gap-2">
              <div className="font-semibold min-w-[30px]">4.</div>
              <div>
                <strong>Check Messages:</strong> After successful tests, check your email inbox and phone for the test messages.
              </div>
            </div>
            
            <Alert className="mt-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Important Notes</AlertTitle>
              <AlertDescription className="space-y-1">
                <div>• Phone numbers must include country code (e.g., +233...)</div>
                <div>• Twilio trial accounts can only send to verified numbers</div>
                <div>• Check spam folder if email doesn't arrive</div>
                <div>• Admin access required to run tests</div>
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
