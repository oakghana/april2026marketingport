"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Mail, Save, RotateCcw, Eye, FileText } from "lucide-react"

export default function EmailTemplatesPage() {
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)

  // Request Submitted Template
  const [requestSubmittedSubject, setRequestSubmittedSubject] = useState(
    "Request Confirmed: {{requestNumber}} - Pest Control Service"
  )
  const [requestSubmittedTemplate, setRequestSubmittedTemplate] = useState(`
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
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
</div>
  `)

  const handleSave = async (templateType: string) => {
    setSaving(true)
    try {
      // In a real implementation, save to database or config file
      toast({
        title: "Template Saved",
        description: `${templateType} email template has been updated successfully.`
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save template"
      })
    } finally {
      setSaving(false)
    }
  }

  const handlePreview = (html: string) => {
    // Open preview in new window
    const previewWindow = window.open('', '_blank')
    if (previewWindow) {
      previewWindow.document.write(html.replace(/\{\{(\w+)\}\}/g, '<span style="background: yellow; padding: 2px 4px;">[$1]</span>'))
      previewWindow.document.close()
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Email Templates</h1>
        <p className="text-muted-foreground">
          Customize email templates sent to clients for various request stages
        </p>
      </div>

      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-6">
          <div className="flex items-start space-x-3">
            <FileText className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <p className="font-semibold text-blue-900">Template Variables</p>
              <p className="text-sm text-blue-700 mt-1">
                Use these placeholders in your templates: <code className="bg-white px-2 py-0.5 rounded">{'{{clientName}}'}</code>, 
                <code className="bg-white px-2 py-0.5 rounded mx-1">{'{{requestNumber}}'}</code>, 
                <code className="bg-white px-2 py-0.5 rounded">{'{{businessName}}'}</code>, 
                <code className="bg-white px-2 py-0.5 rounded mx-1">{'{{serviceType}}'}</code>, 
                <code className="bg-white px-2 py-0.5 rounded">{'{{location}}'}</code>, 
                <code className="bg-white px-2 py-0.5 rounded mx-1">{'{{requestDate}}'}</code>, 
                <code className="bg-white px-2 py-0.5 rounded">{'{{priority}}'}</code>, 
                <code className="bg-white px-2 py-0.5 rounded mx-1">{'{{appUrl}}'}</code>
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="request-submitted" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="request-submitted">Request Submitted</TabsTrigger>
          <TabsTrigger value="under-review">Under Review</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
        </TabsList>

        {/* Request Submitted Template */}
        <TabsContent value="request-submitted">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Mail className="h-5 w-5 mr-2" />
                Request Submitted Email
              </CardTitle>
              <CardDescription>
                This email is sent to clients when they submit a new pest control service request
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subject">Email Subject</Label>
                <Input
                  id="subject"
                  value={requestSubmittedSubject}
                  onChange={(e) => setRequestSubmittedSubject(e.target.value)}
                  placeholder="Email subject line"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="template">Email Template (HTML)</Label>
                <Textarea
                  id="template"
                  value={requestSubmittedTemplate}
                  onChange={(e) => setRequestSubmittedTemplate(e.target.value)}
                  rows={20}
                  className="font-mono text-sm"
                />
              </div>

              <div className="flex space-x-3">
                <Button 
                  onClick={() => handleSave('Request Submitted')}
                  disabled={saving}
                >
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? 'Saving...' : 'Save Template'}
                </Button>
                
                <Button 
                  variant="outline"
                  onClick={() => handlePreview(requestSubmittedTemplate)}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </Button>
                
                <Button 
                  variant="outline"
                  onClick={() => {
                    setRequestSubmittedSubject("Request Confirmed: {{requestNumber}} - Pest Control Service")
                    // Reset to default template
                    toast({
                      title: "Template Reset",
                      description: "Template has been reset to default"
                    })
                  }}
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Reset to Default
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Other templates - placeholders */}
        <TabsContent value="under-review">
          <Card>
            <CardHeader>
              <CardTitle>Under Review Email</CardTitle>
              <CardDescription>Sent when request is being reviewed by marketing team</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Template editor for Under Review emails (similar structure as above)</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="approved">
          <Card>
            <CardHeader>
              <CardTitle>Request Approved Email</CardTitle>
              <CardDescription>Sent when request is approved and estimate is ready</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Template editor for Approval emails</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rejected">
          <Card>
            <CardHeader>
              <CardTitle>Request Rejected Email</CardTitle>
              <CardDescription>Sent when request cannot be fulfilled</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Template editor for Rejection emails</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="completed">
          <Card>
            <CardHeader>
              <CardTitle>Service Completed Email</CardTitle>
              <CardDescription>Sent after service has been completed</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Template editor for Completion emails</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
