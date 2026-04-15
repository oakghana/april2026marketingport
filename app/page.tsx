"use client"

import type React from "react"

import { useState, useEffect, useCallback, memo } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Mail, Lock, AlertCircle, ChevronDown, ChevronUp } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import Image from "next/image"
import RegistrationWizard from "@/components/auth/registration-wizard"

const ErrorDetailsAlert = memo(
  ({
    errorDetails,
    showErrorDetails,
    onToggle,
  }: {
    errorDetails: any
    showErrorDetails: boolean
    onToggle: () => void
  }) => (
    <Alert variant="destructive" className="mb-4 border-red-200 dark:border-red-900">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle className="flex items-center justify-between">
        <span>{errorDetails.type?.replace(/_/g, " ") || "Error"}</span>
        <Button variant="ghost" size="sm" className="h-auto p-0 hover:bg-transparent" onClick={onToggle}>
          {showErrorDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
      </AlertTitle>
      <AlertDescription className="space-y-2">
        <p>{errorDetails.message}</p>
        {errorDetails.hint && <p className="text-sm italic">{errorDetails.hint}</p>}

        {showErrorDetails && (
          <div className="mt-3 space-y-1 rounded-md bg-destructive/10 p-3 text-xs font-mono">
            {errorDetails.code && (
              <p>
                <strong>Error Code:</strong> {errorDetails.code}
              </p>
            )}
            {errorDetails.field && (
              <p>
                <strong>Field:</strong> {errorDetails.field}
              </p>
            )}
            {errorDetails.details && (
              <p>
                <strong>Details:</strong> {errorDetails.details}
              </p>
            )}
          </div>
        )}
      </AlertDescription>
    </Alert>
  ),
)
ErrorDetailsAlert.displayName = "ErrorDetailsAlert"

const OTPVerificationForm = memo(
  ({
    loginEmail,
    otpCode,
    isLoading,
    onCodeChange,
    onSubmit,
    onBack,
  }: {
    loginEmail: string
    otpCode: string
    isLoading: boolean
    onCodeChange: (value: string) => void
    onSubmit: (e: React.FormEvent) => void
    onBack: () => void
  }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="otp-code">Enter OTP Code</Label>
        <p className="text-sm text-muted-foreground mb-2">
          We've sent a 6-digit code to <strong>{loginEmail}</strong>
        </p>
        <Input
          id="otp-code"
          type="text"
          placeholder="Enter 6-digit code"
          value={otpCode}
          onChange={(e) => onCodeChange(e.target.value)}
          maxLength={6}
          className="text-center text-2xl tracking-widest"
          required
        />
      </div>

      <Button
        type="submit"
        className="w-full bg-gradient-to-r from-green-600 to-amber-600 hover:from-green-700 hover:to-amber-700 text-white shadow-lg"
        disabled={isLoading || otpCode.length !== 6}
      >
        {isLoading ? "Verifying..." : "Verify OTP"}
      </Button>

      <Button type="button" variant="outline" className="w-full bg-transparent" onClick={onBack}>
        Back to Login
      </Button>
    </form>
  ),
)
OTPVerificationForm.displayName = "OTPVerificationForm"

const LoginForm = memo(
  ({
    loginEmail,
    loginPassword,
    useOTP,
    isLoading,
    onEmailChange,
    onPasswordChange,
    onToggleOTP,
    onSubmit,
  }: {
    loginEmail: string
    loginPassword: string
    useOTP: boolean
    isLoading: boolean
    onEmailChange: (value: string) => void
    onPasswordChange: (value: string) => void
    onToggleOTP: () => void
    onSubmit: (e: React.FormEvent) => void
  }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="login-email">Email</Label>
        <div className="relative">
          <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            id="login-email"
            type="email"
            placeholder="your.email@qccgh.com"
            value={loginEmail}
            onChange={(e) => onEmailChange(e.target.value)}
            className="pl-10"
            required
          />
        </div>
      </div>

      {!useOTP && (
        <div className="space-y-2">
          <Label htmlFor="login-password">Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              id="login-password"
              type="password"
              placeholder="Enter your password"
              value={loginPassword}
              onChange={(e) => onPasswordChange(e.target.value)}
              className="pl-10"
              required
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <Button type="button" variant="link" className="p-0 h-auto text-sm" onClick={onToggleOTP}>
          {useOTP ? "Use password instead" : "Use OTP instead"}
        </Button>
      </div>

      <Button
        type="submit"
        className="w-full bg-gradient-to-r from-green-600 to-amber-600 hover:from-green-700 hover:to-amber-700 text-white shadow-lg transition-all duration-200"
        disabled={isLoading}
      >
        {isLoading ? "Processing..." : useOTP ? "Send OTP" : "Sign In"}
      </Button>
    </form>
  ),
)
LoginForm.displayName = "LoginForm"

export default function LandingPage() {
  const [isMounted, setIsMounted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [showRegistration, setShowRegistration] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  // Login state
  const [loginEmail, setLoginEmail] = useState("")
  const [loginPassword, setLoginPassword] = useState("")
  const [useOTP, setUseOTP] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState("")

  const [errorDetails, setErrorDetails] = useState<{
    type?: string
    code?: string
    message?: string
    field?: string
    hint?: string
    details?: string
  } | null>(null)
  const [showErrorDetails, setShowErrorDetails] = useState(false)

  // Fix hydration mismatch by only rendering Tabs on client
  useEffect(() => {
    setIsMounted(true)
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const error = params.get("error")
    const message = params.get("message")

    if (error === "session_expired") {
      toast({
        title: "Session Expired",
        description: "Your session has expired. Please log in again to continue.",
        variant: "destructive",
      })
      window.history.replaceState({}, "", "/")
    } else if (error === "account_inactive") {
      toast({
        title: "Account Inactive",
        description:
          message || "Your account has been deactivated or is pending approval. Please contact your administrator.",
        variant: "destructive",
        duration: 10000,
      })
      window.history.replaceState({}, "", "/")
    } else if (error === "profile_access_denied") {
      toast({
        title: "Database Permission Error",
        description:
          "Unable to load your profile due to database permissions. Please ask your administrator to run the RLS setup script (24-fix-user-profiles-rls.sql) from the admin lookup page.",
        variant: "destructive",
        duration: 15000,
      })

      window.history.replaceState({}, "", "/")
    }
  }, [toast])

  const handleOTPLogin = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      setIsLoading(true)
      setErrorDetails(null)

      try {
        const response = await fetch("/api/auth/otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: loginEmail.toLowerCase().trim() }),
        })

        const data = await response.json()

        if (response.ok) {
          setOtpSent(true)
        } else {
          toast({
            title: "OTP Failed",
            description: data.error || "Unable to send OTP",
            variant: "destructive",
          })
        }
      } catch (error) {
        toast({
          title: "Connection Error",
          description: "Unable to reach the server",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    },
    [loginEmail, toast],
  )

  const handleVerifyOTP = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      setIsLoading(true)
      setErrorDetails(null)

      try {
        const response = await fetch("/api/auth/verify-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email: loginEmail.toLowerCase().trim(), token: otpCode }),
        })

        const data = await response.json()

        if (response.ok) {
          toast({
            title: "Login Successful",
            description: "Redirecting to your dashboard...",
          })

          window.location.replace("/dashboard")
        } else {
          toast({
            title: "Verification Failed",
            description: data.error || "Invalid OTP code",
            variant: "destructive",
          })
        }
      } catch (error) {
        toast({
          title: "Connection Error",
          description: "Unable to reach the server",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    },
    [loginEmail, otpCode, toast],
  )

  const handleLogin = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      setIsLoading(true)
      setErrorDetails(null)

      try {
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email: loginEmail.toLowerCase().trim(), password: loginPassword }),
        })

        const data = await response.json()

        if (response.ok) {
          toast({
            title: "Login Successful",
            description: "Redirecting to your dashboard...",
          })

          window.location.replace("/dashboard")
        } else {
          setErrorDetails(data.errorDetails || null)
          toast({
            title: "Login Failed",
            description: data.errorDetails?.message || data.error || "Invalid credentials",
            variant: "destructive",
          })
        }
      } catch (error) {
        setErrorDetails({
          type: "NETWORK_ERROR",
          message: "Failed to connect to the server",
          hint: "Please check your internet connection and try again.",
        })

        toast({
          title: "Connection Error",
          description: "Unable to reach the server",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    },
    [loginEmail, loginPassword, toast],
  )

  const handleRegistrationSuccess = useCallback(() => {
    setShowRegistration(false)
    toast({
      title: "✅ Registration Complete",
      description: "Please wait for admin approval before logging in.",
      duration: 7000,
    })
  }, [toast])

  const handleOTPBack = useCallback(() => {
    setOtpSent(false)
    setOtpCode("")
  }, [])

  const toggleErrorDetails = useCallback(() => {
    setShowErrorDetails((prev) => !prev)
  }, [])

  const handleFormSubmit = useCallback(
    (e: React.FormEvent) => {
      if (useOTP) {
        handleOTPLogin(e)
      } else {
        handleLogin(e)
      }
    },
    [useOTP, handleOTPLogin, handleLogin],
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-amber-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Decorative background pattern */}
      <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center opacity-5"></div>

      <header className="relative border-b bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-sm">
        <div className="container mx-auto px-4 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-green-600 to-amber-600 shadow-lg">
                <span className="text-xl font-bold text-white">QCC</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">Quality Control Company Limited</h1>
                <p className="text-sm text-slate-600 dark:text-slate-400">Marketing & Account Management System</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="relative container mx-auto px-4 py-12">
        <div className="mx-auto max-w-md">
          {showRegistration ? (
            <RegistrationWizard onSuccess={handleRegistrationSuccess} onCancel={() => setShowRegistration(false)} />
          ) : (
            <>
              <div className="mb-8 text-center">
                <div className="mb-6 flex justify-center">
                  <div className="relative">
                    <div className="absolute inset-0 animate-pulse rounded-full bg-gradient-to-r from-green-400 to-amber-400 opacity-20 blur-xl"></div>
                    <Image
                      src="/images/cocobod-logo.png"
                      alt="COCOBOD Logo"
                      width={90}
                      height={90}
                      className="relative rounded-full shadow-2xl ring-4 ring-white dark:ring-slate-800"
                      priority
                    />
                  </div>
                </div>
                <h2 className="mb-2 text-4xl font-bold tracking-tight bg-gradient-to-r from-green-700 to-amber-700 bg-clip-text text-transparent">
                  Welcome Back
                </h2>
                <p className="text-slate-600 dark:text-slate-400">Access your pest control management dashboard</p>
              </div>

              {errorDetails && (
                <ErrorDetailsAlert
                  errorDetails={errorDetails}
                  showErrorDetails={showErrorDetails}
                  onToggle={toggleErrorDetails}
                />
              )}

              <Card className="border-slate-200 dark:border-slate-700 shadow-xl">
                <CardHeader className="space-y-1 bg-gradient-to-br from-green-50 to-amber-50 dark:from-slate-800 dark:to-slate-800 border-b">
                  <CardTitle className="text-2xl">Sign In</CardTitle>
                  <CardDescription>Enter your credentials to access your account</CardDescription>
                </CardHeader>
                <CardContent className="pt-6">
                  {!isMounted ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                  ) : (
                    <>
                      {otpSent ? (
                        <OTPVerificationForm
                          loginEmail={loginEmail}
                          otpCode={otpCode}
                          isLoading={isLoading}
                          onCodeChange={setOtpCode}
                          onSubmit={handleVerifyOTP}
                          onBack={handleOTPBack}
                        />
                      ) : (
                        <LoginForm
                          loginEmail={loginEmail}
                          loginPassword={loginPassword}
                          useOTP={useOTP}
                          isLoading={isLoading}
                          onEmailChange={setLoginEmail}
                          onPasswordChange={setLoginPassword}
                          onToggleOTP={() => setUseOTP(!useOTP)}
                          onSubmit={handleFormSubmit}
                        />
                      )}
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Registration Section Below Login */}
              <Card className="mt-6 border-slate-200 dark:border-slate-700 shadow-lg">
                <CardHeader className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-800 border-b">
                  <CardTitle className="flex items-center gap-2">
                    <span className="text-lg">Create New Account</span>
                  </CardTitle>
                  <CardDescription>Don't have an account? Register for access to the system</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-6">
                  <Alert className="border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/30">
                    <AlertCircle className="h-4 w-4 text-blue-600" />
                    <AlertTitle className="text-blue-900 dark:text-blue-100">Account Approval Required</AlertTitle>
                    <AlertDescription className="text-blue-800 dark:text-blue-200">
                      <p>
                        All new accounts require admin approval before login access is granted. You will receive a
                        confirmation once your account is approved.
                      </p>
                    </AlertDescription>
                  </Alert>

                  <Button
                    type="button"
                    className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg transition-all duration-200"
                    size="lg"
                    onClick={() => setShowRegistration(true)}
                  >
                    Start Registration
                  </Button>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </main>

      <footer className="relative mt-12 border-t border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center justify-center gap-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-green-600 to-amber-600">
                <span className="text-xs font-bold text-white">QCC</span>
              </div>
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                Quality Control Company Limited
              </span>
            </div>
            <div className="text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                © 2025 Quality Control Company Limited - ITD. V.1.1
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                All Rights Reserved • Pest Control & Marketing Management System
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
