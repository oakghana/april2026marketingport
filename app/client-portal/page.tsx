"use client"

import { useState, useEffect } from "react"
import ClientPortalDashboard from "@/components/client-portal/ClientPortalDashboard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, LogIn, UserCheck } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export default function ClientPortalPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(false)
  const [clientEmail, setClientEmail] = useState("")
  const [clientName, setClientName] = useState("")
  const [loginForm, setLoginForm] = useState({
    email: "",
    accessCode: ""
  })
  const { toast } = useToast()

  // Check if already logged in (session storage)
  useEffect(() => {
    const storedEmail = sessionStorage.getItem('client_portal_email')
    const storedName = sessionStorage.getItem('client_portal_name')
    
    if (storedEmail && storedName) {
      setClientEmail(storedEmail)
      setClientName(storedName)
      setIsAuthenticated(true)
    }
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!loginForm.email.trim()) {
      toast({
        variant: "destructive",
        title: "Email Required",
        description: "Please enter your email address"
      })
      return
    }

    setLoading(true)
    try {
      // Simple authentication - check if email exists in client portal access
      const response = await fetch('/api/client-portal/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: loginForm.email,
          access_code: loginForm.accessCode
        })
      })

      const result = await response.json()

      if (result.success) {
        setClientEmail(result.data.client_email)
        setClientName(result.data.client_name)
        setIsAuthenticated(true)
        
        // Store in session
        sessionStorage.setItem('client_portal_email', result.data.client_email)
        sessionStorage.setItem('client_portal_name', result.data.client_name)
        
        toast({
          title: "Welcome!",
          description: `Logged in successfully as ${result.data.client_name}`
        })
      } else {
        throw new Error(result.error || 'Authentication failed')
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: error.message || "Please check your credentials and try again"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    setIsAuthenticated(false)
    setClientEmail("")
    setClientName("")
    sessionStorage.removeItem('client_portal_email')
    sessionStorage.removeItem('client_portal_name')
    setLoginForm({ email: "", accessCode: "" })
    
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out"
    })
  }

  if (isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b">
          <div className="container mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <h1 className="text-xl font-semibold text-gray-900">
                  Pest Control Services - Client Portal
                </h1>
              </div>
              <div className="flex items-center space-x-4">
                <span className="text-sm text-muted-foreground">
                  Logged in as: {clientName}
                </span>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  Logout
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard */}
        <ClientPortalDashboard 
          clientEmail={clientEmail} 
          clientName={clientName} 
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
              <UserCheck className="h-6 w-6 text-blue-600" />
            </div>
            <CardTitle className="text-2xl">Client Portal Login</CardTitle>
            <p className="text-muted-foreground">
              Access your estimates, invoices, and payment receipts
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({...loginForm, email: e.target.value})}
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="accessCode">Access Code (Optional)</Label>
                <Input
                  id="accessCode"
                  type="password"
                  placeholder="Enter access code if provided"
                  value={loginForm.accessCode}
                  onChange={(e) => setLoginForm({...loginForm, accessCode: e.target.value})}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Leave blank if you don't have an access code
                </p>
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Logging in...
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4 mr-2" />
                    Access Portal
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">How to Access:</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Enter the email address used for your service requests</li>
                <li>• You'll see all approved estimates, invoices, and receipts</li>
                <li>• Download PDF documents directly to your device</li>
                <li>• All documents are securely stored and expire after 90 days</li>
              </ul>
            </div>

            <div className="mt-4 text-center text-sm text-muted-foreground">
              Need help? Contact us at{" "}
              <a href="mailto:support@pestcontrol.com" className="text-blue-600 hover:underline">
                support@pestcontrol.com
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
