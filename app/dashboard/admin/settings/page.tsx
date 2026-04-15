"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Mail, MessageSquare, Save, Loader2, CheckCircle, Send, FileText, Clipboard, Smartphone, Globe, Shield } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Textarea } from "@/components/ui/textarea"

export default function SettingsPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [copyingTemplate, setCopyingTemplate] = useState(false)
  
  // Test settings
  const [testEmail, setTestEmail] = useState("")
  const [testPhone, setTestPhone] = useState("")
  const [testMomoPhone, setTestMomoPhone] = useState("+233")
  const [testResults, setTestResults] = useState<{
    smtp?: { success: boolean; message: string; details?: string }
    twilio?: { success: boolean; message: string; details?: string }
    momo?: { success: boolean; message: string; details?: string }
  }>({})
  
  const [smtpSettings, setSmtpSettings] = useState({
    smtp_host: "smtp.gmail.com",
    smtp_port: "587",
    smtp_username: "noreply@qcc.com",
    smtp_password: "",
    smtp_from_email: "noreply@qcc.com",
    smtp_from_name: "QCC Marketing App",
  })

  const [twilioSettings, setTwilioSettings] = useState({
    twilio_account_sid: "",
    twilio_auth_token: "",
    twilio_phone_number: "",
    twilio_default_message: "Payment reminder from QCC: Your invoice is due. Please make payment at your earliest convenience.",
  })

  const [momoSettings, setMomoSettings] = useState({
    provider_name: "QCC Mobile Money",
    gateway_url: "https://api.kowri.app",
    app_type: "API App",
    app_id: "",
    app_reference: "info@qccgh.com",
    username: "info@qccgh.com",
    app_secret: "Password0",
    public_domain_url: "",
    callback_url: "",
    login_url: "https://biz.kowri.app/app",
    ussd_code: "*227*6119#",
    marketplace_link: "https://collections.kowri.app/6119",
  })

  const templatePlaceholders = [
    "clientName",
    "requestNumber",
    "businessName",
    "serviceType",
    "location",
    "requestDate",
    "priority",
    "appUrl",
  ]

  const requestSubmittedTemplatePreview = `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
    <h1 style="margin: 0; font-size: 28px;">✅ Request Confirmation</h1>
    <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Your Pest Control Service Request Has Been Received</p>
  </div>
  
  <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
    <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
      Dear <strong>{{clientName}}</strong>,
    </p>
    
    <p style="font-size: 15px; color: #374151; line-height: 1.6;">
      Thank you for submitting your pest control service request. We have successfully received your request and our team will begin processing it shortly.
    </p>
    
    <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 25px 0;">
      <h3 style="margin: 0 0 15px 0; color: #1f2937; font-size: 18px;">📋 Request Details</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Request Number:</strong></td>
          <td style="padding: 8px 0; color: #111827; font-size: 14px;">{{requestNumber}}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Business Name:</strong></td>
          <td style="padding: 8px 0; color: #111827; font-size: 14px;">{{businessName}}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Service Type:</strong></td>
          <td style="padding: 8px 0; color: #111827; font-size: 14px;">{{serviceType}}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Location:</strong></td>
          <td style="padding: 8px 0; color: #111827; font-size: 14px;">{{location}}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Submitted On:</strong></td>
          <td style="padding: 8px 0; color: #111827; font-size: 14px;">{{requestDate}}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-size: 14px;"><strong>Priority:</strong></td>
          <td style="padding: 8px 0; color: #111827; font-size: 14px;">{{priority}}</td>
        </tr>
      </table>
    </div>
    
    <div style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0;">
      <p style="margin: 0; color: #1e40af; font-size: 14px;">
        <strong>📌 Current Status:</strong> Request Submitted
      </p>
      <p style="margin: 10px 0 0 0; color: #1e40af; font-size: 14px;">
        <strong>🔄 Next Step:</strong> Our marketing team will review and assign a specialist to your request.
      </p>
    </div>
    
    <p style="font-size: 15px; color: #374151; line-height: 1.6; margin-top: 25px;">
      You will receive email notifications as your request progresses through each stage of our workflow.
    </p>
    
    <div style="text-align: center; margin-top: 30px;">
      <a href="{{appUrl}}/dashboard" 
         style="display: inline-block; background: #3b82f6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600;">
        Track Your Request
      </a>
    </div>
    
    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
    
    <p style="color: #6b7280; font-size: 13px; margin: 0;">
      <strong>Need help?</strong> Contact us at <a href="mailto:qualitycontrolcompanyltd@gmail.com" style="color: #3b82f6;">qualitycontrolcompanyltd@gmail.com</a>
    </p>
    
    <p style="color: #9ca3af; font-size: 12px; margin: 15px 0 0 0;">
      This is an automated notification from QCC Marketing & Accounts Management System.
    </p>
  </div>
</div>`
  const handleCopyTemplate = async () => {
    try {
      setCopyingTemplate(true)
      await navigator.clipboard.writeText(requestSubmittedTemplatePreview)
      toast({
        title: "Copied",
        description: "Request confirmation template copied to clipboard",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy template",
        variant: "destructive",
      })
    } finally {
      setCopyingTemplate(false)
    }
  }

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/admin/settings")
      const data = await response.json()

      if (data.settings) {
        if (data.settings.smtp) {
          setSmtpSettings({
            smtp_host: data.settings.smtp.smtp_host || "smtp.gmail.com",
            smtp_port: data.settings.smtp.smtp_port || "587",
            smtp_username: data.settings.smtp.smtp_username || "",
            smtp_password: data.settings.smtp.smtp_password || "",
            smtp_from_email: data.settings.smtp.smtp_from_email || "noreply@qcc.com",
            smtp_from_name: data.settings.smtp.smtp_from_name || "QCC Marketing App",
          })
        }

        if (data.settings.twilio) {
          setTwilioSettings({
            twilio_account_sid: data.settings.twilio.twilio_account_sid || "",
            twilio_auth_token: data.settings.twilio.twilio_auth_token || "",
            twilio_phone_number: data.settings.twilio.twilio_phone_number || "",
            twilio_default_message: data.settings.twilio.twilio_default_message || "Payment reminder from QCC: Your invoice is due. Please make payment at your earliest convenience.",
          })
        }

        if (data.settings.momo) {
          setMomoSettings({
            provider_name: data.settings.momo.provider_name || "QCC Mobile Money",
            gateway_url: data.settings.momo.gateway_url || "https://api.kowri.app",
            app_type: data.settings.momo.app_type || "API App",
            app_id: data.settings.momo.app_id || "",
            app_reference: data.settings.momo.app_reference || "info@qccgh.com",
            username: data.settings.momo.username || data.settings.momo.app_reference || "info@qccgh.com",
            app_secret: data.settings.momo.app_secret || "Password0",
            public_domain_url: data.settings.momo.public_domain_url || "",
            callback_url: data.settings.momo.callback_url || "",
            login_url: data.settings.momo.login_url || "https://biz.kowri.app/app",
            ussd_code: data.settings.momo.ussd_code || "*227*6119#",
            marketplace_link: data.settings.momo.marketplace_link || "https://collections.kowri.app/6119",
          })
        }
      }
    } catch (error) {
      console.error("[v0] Error loading settings:", error)
      toast({
        title: "Error",
        description: "Failed to load settings",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSaveSmtp = async () => {
    try {
      setSaving(true)
      
      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "smtp",
          settings: smtpSettings,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to save settings")
      }

      toast({
        title: "Success",
        description: "SMTP settings saved successfully",
      })
    } catch (error: any) {
      console.error("[v0] Error saving SMTP settings:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save SMTP settings",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleSaveTwilio = async () => {
    try {
      setSaving(true)
      
      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "twilio",
          settings: twilioSettings,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to save settings")
      }

      toast({
        title: "Success",
        description: "Twilio settings saved successfully",
      })
    } catch (error: any) {
      console.error("[v0] Error saving Twilio settings:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save Twilio settings",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleSaveMomo = async () => {
    try {
      setSaving(true)

      const callbackUrl = `${momoSettings.public_domain_url.replace(/\/$/, "")}/api/payments/momo/callback`
      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "momo",
          settings: {
            ...momoSettings,
            callback_url: callbackUrl,
          },
        }),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to save Kowri settings")
      }

      setMomoSettings((prev) => ({ ...prev, callback_url: callbackUrl }))
      toast({
        title: "Success",
        description: "Kowri and Mobile Money settings saved successfully",
      })
    } catch (error: any) {
      console.error("[v0] Error saving Kowri settings:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save Kowri settings",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleTestSMTP = async () => {
    if (!testEmail.trim()) {
      toast({
        title: "Error",
        description: "Please enter a test email address",
        variant: "destructive",
      })
      return
    }

    try {
      setTesting(true)
      setTestResults({ ...testResults, smtp: undefined })
      
      const response = await fetch("/api/admin/test-smtp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: testEmail.trim(),
        }),
      })

      const data = await response.json()

      setTestResults({
        ...testResults,
        smtp: {
          success: data.success,
          message: data.message,
          details: data.details,
        },
      })

      toast({
        title: data.success ? "Success" : "Error",
        description: data.message,
        variant: data.success ? "default" : "destructive",
      })
    } catch (error: any) {
      console.error("[v0] Error testing SMTP:", error)
      const errorResult = {
        success: false,
        message: "Failed to test SMTP connection",
        details: error.message,
      }
      setTestResults({ ...testResults, smtp: errorResult })
      
      toast({
        title: "Error",
        description: errorResult.message,
        variant: "destructive",
      })
    } finally {
      setTesting(false)
    }
  }

  const handleTestTwilio = async () => {
    if (!testPhone.trim()) {
      toast({
        title: "Error",
        description: "Please enter a test phone number",
        variant: "destructive",
      })
      return
    }

    try {
      setTesting(true)
      setTestResults({ ...testResults, twilio: undefined })
      
      const response = await fetch("/api/admin/test-twilio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: testPhone.trim(),
        }),
      })

      const data = await response.json()

      setTestResults({
        ...testResults,
        twilio: {
          success: data.success,
          message: data.message,
          details: data.details,
        },
      })

      toast({
        title: data.success ? "Success" : "Error",
        description: data.message,
        variant: data.success ? "default" : "destructive",
      })
    } catch (error: any) {
      console.error("[v0] Error testing Twilio:", error)
      const errorResult = {
        success: false,
        message: "Failed to test Twilio SMS",
        details: error.message,
      }
      setTestResults({ ...testResults, twilio: errorResult })
      
      toast({
        title: "Error",
        description: errorResult.message,
        variant: "destructive",
      })
    } finally {
      setTesting(false)
    }
  }

  const handleTestMomo = async () => {
    if (!testMomoPhone.trim()) {
      toast({
        title: "Error",
        description: "Please enter a phone number for the Kowri test",
        variant: "destructive",
      })
      return
    }

    try {
      setTesting(true)
      setTestResults({ ...testResults, momo: undefined })

      const response = await fetch("/api/admin/test-momo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: testMomoPhone.trim(),
          amount: 1,
        }),
      })

      const data = await response.json()
      const result = {
        success: response.ok && data.success,
        message: data.message || (data.success ? "Kowri test request sent" : "Kowri test failed"),
        details: data.details || data.code || undefined,
      }

      setTestResults({ ...testResults, momo: result })
      toast({
        title: result.success ? "Success" : "Error",
        description: result.message,
        variant: result.success ? "default" : "destructive",
      })
    } catch (error: any) {
      console.error("[v0] Error testing Kowri MoMo:", error)
      const errorResult = {
        success: false,
        message: "Failed to send Kowri MoMo test",
        details: error.message,
      }
      setTestResults({ ...testResults, momo: errorResult })
      toast({
        title: "Error",
        description: errorResult.message,
        variant: "destructive",
      })
    } finally {
      setTesting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">System Settings</h1>
        <p className="text-muted-foreground mt-1">Configure SMTP, Twilio, Kowri Mobile Money, and system integrations</p>
      </div>

      <Tabs defaultValue="smtp" className="space-y-6">
        <TabsList>
          <TabsTrigger value="smtp">
            <Mail className="mr-2 h-4 w-4" />
            SMTP Configuration
          </TabsTrigger>
          <TabsTrigger value="twilio">
            <MessageSquare className="mr-2 h-4 w-4" />
            Twilio SMS
          </TabsTrigger>
          <TabsTrigger value="momo">
            <Smartphone className="mr-2 h-4 w-4" />
            Kowri / MoMo
          </TabsTrigger>
          <TabsTrigger value="emailTemplates">
            <FileText className="mr-2 h-4 w-4" />
            Email Templates
          </TabsTrigger>
          <TabsTrigger value="test">
            <CheckCircle className="mr-2 h-4 w-4" />
            Test Services / Kowri
          </TabsTrigger>
        </TabsList>
        <TabsContent value="emailTemplates">
          <Card>
            <CardHeader>
              <CardTitle>Client Request Email Template</CardTitle>
              <CardDescription>
                Default HTML template sent to clients after submitting a service request. Update the live template in <code>/dashboard/admin/email-templates</code>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="p-4 rounded-md border border-blue-200 bg-blue-50 text-sm text-blue-800">
                <p className="font-semibold">Available placeholders</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {templatePlaceholders.map((token) => (
                    <code key={token} className="bg-white px-2 py-0.5 rounded text-blue-900">
                      {`{{${token}}}`}
                    </code>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="requestTemplate">Request Confirmation Template</Label>
                <Textarea
                  id="requestTemplate"
                  value={requestSubmittedTemplatePreview}
                  className="font-mono text-xs h-[400px]"
                  readOnly
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button onClick={handleCopyTemplate} disabled={copyingTemplate}>
                  <Clipboard className="mr-2 h-4 w-4" />
                  {copyingTemplate ? "Copying..." : "Copy HTML"}
                </Button>
                <p className="text-sm text-muted-foreground">
                  To make permanent changes, open <code>lib/workflow-notifications.ts</code> → <code>sendRequestSubmittedEmail</code> or use the Email Templates admin page.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="smtp">
          <Card>
            <CardHeader>
              <CardTitle>SMTP Email Configuration</CardTitle>
              <CardDescription>Configure email server settings for sending notifications and reminders</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="smtpHost">SMTP Host *</Label>
                  <Input
                    id="smtpHost"
                    value={smtpSettings.smtp_host}
                    onChange={(e) => setSmtpSettings({ ...smtpSettings, smtp_host: e.target.value })}
                    placeholder="smtp.gmail.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtpPort">SMTP Port *</Label>
                  <Input
                    id="smtpPort"
                    value={smtpSettings.smtp_port}
                    onChange={(e) => setSmtpSettings({ ...smtpSettings, smtp_port: e.target.value })}
                    placeholder="587"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="smtpUsername">SMTP Username *</Label>
                <Input
                  id="smtpUsername"
                  value={smtpSettings.smtp_username}
                  onChange={(e) => setSmtpSettings({ ...smtpSettings, smtp_username: e.target.value })}
                  placeholder="your-email@domain.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="smtpPassword">SMTP Password *</Label>
                <Input
                  id="smtpPassword"
                  type="password"
                  value={smtpSettings.smtp_password}
                  onChange={(e) => setSmtpSettings({ ...smtpSettings, smtp_password: e.target.value })}
                  placeholder="Enter SMTP password"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="fromEmail">From Email *</Label>
                  <Input
                    id="fromEmail"
                    type="email"
                    value={smtpSettings.smtp_from_email}
                    onChange={(e) => setSmtpSettings({ ...smtpSettings, smtp_from_email: e.target.value })}
                    placeholder="noreply@qcc.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fromName">From Name *</Label>
                  <Input
                    id="fromName"
                    value={smtpSettings.smtp_from_name}
                    onChange={(e) => setSmtpSettings({ ...smtpSettings, smtp_from_name: e.target.value })}
                    placeholder="QCC Marketing App"
                  />
                </div>
              </div>

              <Button onClick={handleSaveSmtp} className="mt-4" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save SMTP Settings
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="twilio">
          <Card>
            <CardHeader>
              <CardTitle>Twilio SMS Configuration</CardTitle>
              <CardDescription>Configure Twilio settings for sending SMS notifications to clients</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="accountSid">Account SID *</Label>
                <Input
                  id="accountSid"
                  value={twilioSettings.twilio_account_sid}
                  onChange={(e) => setTwilioSettings({ ...twilioSettings, twilio_account_sid: e.target.value })}
                  placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="authToken">Auth Token *</Label>
                <Input
                  id="authToken"
                  type="password"
                  value={twilioSettings.twilio_auth_token}
                  onChange={(e) => setTwilioSettings({ ...twilioSettings, twilio_auth_token: e.target.value })}
                  placeholder="Enter Twilio auth token"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Twilio Phone Number *</Label>
                <Input
                  id="phoneNumber"
                  value={twilioSettings.twilio_phone_number}
                  onChange={(e) => setTwilioSettings({ ...twilioSettings, twilio_phone_number: e.target.value })}
                  placeholder="+1234567890"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="defaultMessage">Default SMS Message Template</Label>
                <textarea
                  id="defaultMessage"
                  value={twilioSettings.twilio_default_message}
                  onChange={(e) => setTwilioSettings({ ...twilioSettings, twilio_default_message: e.target.value })}
                  className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Enter default SMS message template"
                />
                <p className="text-xs text-muted-foreground">
                  This message will be used for payment reminders to defaulting clients
                </p>
              </div>

              <Button onClick={handleSaveTwilio} className="mt-4" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Twilio Settings
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="momo">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Smartphone className="h-5 w-5" />
                  Kowri API App Configuration
                </CardTitle>
                <CardDescription>
                  Keep the admin setup aligned with the live Kowri payment gateway and registered portal application.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="providerName">Provider Name</Label>
                    <Input
                      id="providerName"
                      value={momoSettings.provider_name}
                      onChange={(e) => setMomoSettings({ ...momoSettings, provider_name: e.target.value })}
                      placeholder="QCC Mobile Money"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="appType">Application Type</Label>
                    <Input
                      id="appType"
                      value={momoSettings.app_type}
                      onChange={(e) => setMomoSettings({ ...momoSettings, app_type: e.target.value })}
                      placeholder="API App"
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="gatewayUrl">Live Gateway URL</Label>
                    <Input
                      id="gatewayUrl"
                      value={momoSettings.gateway_url}
                      onChange={(e) => setMomoSettings({ ...momoSettings, gateway_url: e.target.value })}
                      placeholder="https://api.kowri.app"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="publicDomain">Registered Domain URL</Label>
                    <Input
                      id="publicDomain"
                      value={momoSettings.public_domain_url}
                      onChange={(e) => setMomoSettings({ ...momoSettings, public_domain_url: e.target.value })}
                      placeholder="https://your-domain.example"
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="appId">App ID</Label>
                    <Input
                      id="appId"
                      value={momoSettings.app_id}
                      onChange={(e) => setMomoSettings({ ...momoSettings, app_id: e.target.value })}
                      placeholder="Kowri app ID"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="appReference">App Reference / Identifier</Label>
                    <Input
                      id="appReference"
                      value={momoSettings.app_reference}
                      onChange={(e) => setMomoSettings({ ...momoSettings, app_reference: e.target.value, username: e.target.value })}
                      placeholder="info@qccgh.com"
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="username">Portal Username</Label>
                    <Input
                      id="username"
                      value={momoSettings.username}
                      onChange={(e) => setMomoSettings({ ...momoSettings, username: e.target.value })}
                      placeholder="Email address"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="appSecret">App Secret</Label>
                    <Input
                      id="appSecret"
                      type="password"
                      value={momoSettings.app_secret}
                      onChange={(e) => setMomoSettings({ ...momoSettings, app_secret: e.target.value })}
                      placeholder="Password"
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="loginUrl">Kowri Login Page</Label>
                    <Input
                      id="loginUrl"
                      value={momoSettings.login_url}
                      onChange={(e) => setMomoSettings({ ...momoSettings, login_url: e.target.value })}
                      placeholder="https://biz.kowri.app/app"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ussdCode">USSD Code</Label>
                    <Input
                      id="ussdCode"
                      value={momoSettings.ussd_code}
                      onChange={(e) => setMomoSettings({ ...momoSettings, ussd_code: e.target.value })}
                      placeholder="*227*6119#"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="marketplaceLink">Marketplace Link</Label>
                    <Input
                      id="marketplaceLink"
                      value={momoSettings.marketplace_link}
                      onChange={(e) => setMomoSettings({ ...momoSettings, marketplace_link: e.target.value })}
                      placeholder="https://collections.kowri.app/6119"
                    />
                  </div>
                </div>

                <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 space-y-3">
                  <div>
                    <div className="flex items-center gap-2 font-semibold">
                      <Globe className="h-4 w-4" />
                      Active callback URL
                    </div>
                    <p className="mt-2 break-all">{(momoSettings.public_domain_url || "").replace(/\/$/, "")}/api/payments/momo/callback</p>
                  </div>
                  <div className="grid gap-2 md:grid-cols-3 text-xs">
                    <div className="rounded border border-emerald-200 bg-white/80 p-2">
                      <p className="font-semibold">Portal Login</p>
                      <a href={momoSettings.login_url} target="_blank" rel="noreferrer" className="text-emerald-700 underline break-all">{momoSettings.login_url}</a>
                    </div>
                    <div className="rounded border border-emerald-200 bg-white/80 p-2">
                      <p className="font-semibold">USSD Code</p>
                      <p>{momoSettings.ussd_code || "*227*6119#"}</p>
                    </div>
                    <div className="rounded border border-emerald-200 bg-white/80 p-2">
                      <p className="font-semibold">Marketplace Link</p>
                      <a href={momoSettings.marketplace_link} target="_blank" rel="noreferrer" className="text-emerald-700 underline break-all">Open Link</a>
                    </div>
                  </div>
                </div>

                <div className="rounded-md border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
                  <div className="flex items-center gap-2 font-semibold">
                    <Shield className="h-4 w-4" />
                    Kowri portal checklist
                  </div>
                  <ol className="mt-2 list-decimal space-y-1 pl-5">
                    <li>Login to the Kowri Business platform, open Settings, then Applications.</li>
                    <li>Click Add New Application.</li>
                    <li>Select API App as the Application Type.</li>
                    <li>Enter your organisation name as the application name.</li>
                    <li>Enter the username as the business email address.</li>
                    <li>Enter the app secret or password set for the device.</li>
                    <li>Insert the public Domain URL shown above, not localhost.</li>
                    <li>If using createInvoice, update the callback URL field with the callback shown above. If using payNow, use checkStatus for polling.</li>
                    <li>Branch is optional and only required if your business has created branches.</li>
                    <li>Mapped Collections are optional unless you need specific pay items mapped.</li>
                    <li>The default collection is the active collection currently set for the business.</li>
                  </ol>
                  <div className="mt-3 rounded border border-blue-300 bg-white/70 p-3 text-xs leading-5 text-blue-900">
                    <p><strong>NB:</strong> API device setup uses three main authentication values:</p>
                    <p>a. App ID — generated after application setup.</p>
                    <p>b. App Reference / Identifier — the short name or email used during setup.</p>
                    <p>c. App Secret — the password or secret set during device setup.</p>
                  </div>
                </div>

                <Button onClick={handleSaveMomo} disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Kowri Settings
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            <Card className="border-emerald-200 bg-emerald-50/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-emerald-700" />
                  Quick Kowri Test
                </CardTitle>
                <CardDescription>
                  Use this visible option to send a GH₵1 live MoMo test with the saved Kowri settings.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="quickKowriPhone">Test Phone Number *</Label>
                  <Input
                    id="quickKowriPhone"
                    type="tel"
                    value={testMomoPhone}
                    onChange={(e) => setTestMomoPhone(e.target.value)}
                    placeholder="+233208161477"
                  />
                  <p className="text-xs text-muted-foreground">
                    Ghana format is supported. Use +233208161477 or 0208161477.
                  </p>
                </div>

                <Button onClick={handleTestMomo} disabled={testing || !testMomoPhone.trim()}>
                  {testing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending GH₵1 Test...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Send GH₵1 Kowri Test
                    </>
                  )}
                </Button>

                {testResults.momo && (
                  <div className={`p-3 rounded-md border ${
                    testResults.momo.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
                  }`}>
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle className={`h-4 w-4 ${
                        testResults.momo.success ? 'text-green-600' : 'text-red-600'
                      }`} />
                      <span className={`font-medium text-sm ${
                        testResults.momo.success ? 'text-green-800' : 'text-red-800'
                      }`}>
                        {testResults.momo.success ? 'Success' : 'Failed'}
                      </span>
                    </div>
                    <p className={`text-sm ${
                      testResults.momo.success ? 'text-green-700' : 'text-red-700'
                    }`}>
                      {testResults.momo.message}
                    </p>
                    {testResults.momo.details && (
                      <p className={`text-xs mt-2 ${
                        testResults.momo.success ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {testResults.momo.details}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="test">
          <div className="space-y-6">
            <Card className="border-emerald-200 bg-emerald-50/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Smartphone className="h-5 w-5 text-emerald-700" />
                  Kowri Payment Channels & Test
                </CardTitle>
                <CardDescription>
                  Use the active Kowri channels below or run a GH₵1 live test from this page.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded border bg-white p-3">
                    <p className="text-sm font-semibold">USSD Code</p>
                    <p className="mt-1 text-base font-bold">{momoSettings.ussd_code || "*227*6119#"}</p>
                  </div>
                  <div className="rounded border bg-white p-3 md:col-span-2">
                    <p className="text-sm font-semibold">Marketplace Link</p>
                    <a
                      href={momoSettings.marketplace_link}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 block break-all text-blue-700 underline"
                    >
                      {momoSettings.marketplace_link || "https://collections.kowri.app/6119"}
                    </a>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button asChild variant="outline">
                    <a href={`tel:${(momoSettings.ussd_code || '*227*6119#').replace('#', '%23')}`}>Dial USSD</a>
                  </Button>
                  <Button asChild variant="outline">
                    <a href={momoSettings.marketplace_link || 'https://collections.kowri.app/6119'} target="_blank" rel="noreferrer">Open Marketplace</a>
                  </Button>
                </div>

                <div className="grid gap-4 md:grid-cols-[1fr_auto]">
                  <div className="space-y-2">
                    <Label htmlFor="topKowriPhone">Kowri Test Phone Number *</Label>
                    <Input
                      id="topKowriPhone"
                      type="tel"
                      value={testMomoPhone}
                      onChange={(e) => setTestMomoPhone(e.target.value)}
                      placeholder="+233208161477"
                    />
                  </div>
                  <div className="flex items-end">
                    <Button onClick={handleTestMomo} disabled={testing || !testMomoPhone.trim()} className="w-full md:w-auto">
                      {testing ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Testing...
                        </>
                      ) : (
                        <>
                          <Send className="mr-2 h-4 w-4" />
                          Test Kowri Payment
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {testResults.momo && (
                  <div className={`p-3 rounded-md border ${
                    testResults.momo.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
                  }`}>
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle className={`h-4 w-4 ${
                        testResults.momo.success ? 'text-green-600' : 'text-red-600'
                      }`} />
                      <span className={`font-medium text-sm ${
                        testResults.momo.success ? 'text-green-800' : 'text-red-800'
                      }`}>
                        {testResults.momo.success ? 'Success' : 'Failed'}
                      </span>
                    </div>
                    <p className={`text-sm ${
                      testResults.momo.success ? 'text-green-700' : 'text-red-700'
                    }`}>
                      {testResults.momo.message}
                    </p>
                    {testResults.momo.details && (
                      <p className={`text-xs mt-2 ${
                        testResults.momo.success ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {testResults.momo.details}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-3">
            {/* SMTP Test */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Test SMTP Email
                </CardTitle>
                <CardDescription>Send a test email to verify SMTP configuration</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="testEmail">Test Email Address *</Label>
                  <Input
                    id="testEmail"
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="test@example.com"
                  />
                </div>

                <Button 
                  onClick={handleTestSMTP} 
                  className="w-full" 
                  disabled={testing || !testEmail.trim()}
                >
                  {testing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending Test Email...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Send Test Email
                    </>
                  )}
                </Button>

                {testResults.smtp && (
                  <div className={`p-3 rounded-md border ${
                    testResults.smtp.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
                  }`}>
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle className={`h-4 w-4 ${
                        testResults.smtp.success ? 'text-green-600' : 'text-red-600'
                      }`} />
                      <span className={`font-medium text-sm ${
                        testResults.smtp.success ? 'text-green-800' : 'text-red-800'
                      }`}>
                        {testResults.smtp.success ? 'Success' : 'Failed'}
                      </span>
                    </div>
                    <p className={`text-sm ${
                      testResults.smtp.success ? 'text-green-700' : 'text-red-700'
                    }`}>
                      {testResults.smtp.message}
                    </p>
                    {testResults.smtp.details && (
                      <p className={`text-xs mt-2 ${
                        testResults.smtp.success ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {testResults.smtp.details}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Twilio Test */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Test Twilio SMS
                </CardTitle>
                <CardDescription>Send a test SMS to verify Twilio configuration</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="testPhone">Test Phone Number *</Label>
                  <Input
                    id="testPhone"
                    type="tel"
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="+1234567890"
                  />
                  <p className="text-xs text-muted-foreground">
                    Include country code (e.g., +1 for US, +233 for Ghana)
                  </p>
                </div>

                <Button 
                  onClick={handleTestTwilio} 
                  className="w-full" 
                  disabled={testing || !testPhone.trim()}
                >
                  {testing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending Test SMS...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Send Test SMS
                    </>
                  )}
                </Button>

                {testResults.twilio && (
                  <div className={`p-3 rounded-md border ${
                    testResults.twilio.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
                  }`}>
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle className={`h-4 w-4 ${
                        testResults.twilio.success ? 'text-green-600' : 'text-red-600'
                      }`} />
                      <span className={`font-medium text-sm ${
                        testResults.twilio.success ? 'text-green-800' : 'text-red-800'
                      }`}>
                        {testResults.twilio.success ? 'Success' : 'Failed'}
                      </span>
                    </div>
                    <p className={`text-sm ${
                      testResults.twilio.success ? 'text-green-700' : 'text-red-700'
                    }`}>
                      {testResults.twilio.message}
                    </p>
                    {testResults.twilio.details && (
                      <p className={`text-xs mt-2 ${
                        testResults.twilio.success ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {testResults.twilio.details}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Smartphone className="h-5 w-5" />
                  Test Kowri MoMo
                </CardTitle>
                <CardDescription>Send a live GH₵1 simulation request using the current Kowri API settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="testMomoPhone">Test Phone Number *</Label>
                  <Input
                    id="testMomoPhone"
                    type="tel"
                    value={testMomoPhone}
                    onChange={(e) => setTestMomoPhone(e.target.value)}
                    placeholder="+233208161477"
                  />
                  <p className="text-xs text-muted-foreground">
                    This sends a GH₵1 live simulation request through the configured Kowri gateway.
                  </p>
                </div>

                <Button
                  onClick={handleTestMomo}
                  className="w-full"
                  disabled={testing || !testMomoPhone.trim()}
                >
                  {testing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending GH₵1 Test...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Send GH₵1 Kowri Test
                    </>
                  )}
                </Button>

                {testResults.momo && (
                  <div className={`p-3 rounded-md border ${
                    testResults.momo.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
                  }`}>
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle className={`h-4 w-4 ${
                        testResults.momo.success ? 'text-green-600' : 'text-red-600'
                      }`} />
                      <span className={`font-medium text-sm ${
                        testResults.momo.success ? 'text-green-800' : 'text-red-800'
                      }`}>
                        {testResults.momo.success ? 'Success' : 'Failed'}
                      </span>
                    </div>
                    <p className={`text-sm ${
                      testResults.momo.success ? 'text-green-700' : 'text-red-700'
                    }`}>
                      {testResults.momo.message}
                    </p>
                    {testResults.momo.details && (
                      <p className={`text-xs mt-2 ${
                        testResults.momo.success ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {testResults.momo.details}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Testing Instructions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div>
                  <h4 className="font-medium">SMTP Email Test:</h4>
                  <p className="text-muted-foreground">
                    • Ensure SMTP settings are saved before testing
                    • Check your spam/junk folder if email doesn't arrive
                    • Test email will contain system configuration details
                  </p>
                </div>
                <div>
                  <h4 className="font-medium">Twilio SMS Test:</h4>
                  <p className="text-muted-foreground">
                    • Verify Twilio settings are saved before testing
                    • Use international format (+country code) for phone numbers
                    • Test SMS will contain a simple verification message
                  </p>
                </div>
                <div>
                  <h4 className="font-medium">Kowri MoMo Test:</h4>
                  <p className="text-muted-foreground">
                    • Save the Kowri gateway, App ID, reference, and secret first
                    • Use a Ghana number in +233 format or local 0XXXXXXXXX format
                    • The test sends a GH₵1 live request and will report if Kowri did not generate a real prompt
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
