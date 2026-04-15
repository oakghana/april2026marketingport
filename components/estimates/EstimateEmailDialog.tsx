"use client"

import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Mail, Send, Loader2, Link as LinkIcon, FileDown, Clipboard, ClipboardCheck, RefreshCcw, CheckCircle2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface EstimateEmailProps {
  estimateId: string
  clientName: string
  clientEmail: string
  jcrNumber: string
  businessName?: string
  onEmailSent?: () => void
}

export default function EstimateEmailDialog({ 
  estimateId, 
  clientName, 
  clientEmail, 
  jcrNumber, 
  businessName,
  onEmailSent 
}: EstimateEmailProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [copiedLink, setCopiedLink] = useState<"view" | "pdf" | null>(null)
  const [lastSentAt, setLastSentAt] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    recipient_email: clientEmail,
    recipient_name: clientName,
    subject: `Estimate ${jcrNumber} - ${businessName || clientName}`,
    message: `Dear ${clientName},

Please find below your service estimate for the pest control services requested.

We have carefully prepared this estimate based on your specific requirements and our professional assessment of the work needed.

If you have any questions about this estimate or would like to discuss any aspects of the proposed service, please don't hesitate to contact us.

You can view your estimate online here:

[View Estimate]

Download a PDF copy here:

[Download Estimate PDF]

Thank you for considering our services.`,
    include_details: true,
    include_view_link: true,
    include_pdf_link: true
  })

  const { toast } = useToast()

  const [origin, setOrigin] = useState(() => (
    typeof window !== "undefined" ? window.location.origin : process.env.NEXT_PUBLIC_APP_URL || ""
  ))

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin)
    }
  }, [])

  const viewLink = useMemo(() =>
    origin ? `${origin}/dashboard/estimates/view/${estimateId}` : "",
  [origin, estimateId])

  const pdfLink = useMemo(() =>
    origin ? `${origin}/api/pest-control-estimates/${estimateId}/pdf` : "",
  [origin, estimateId])

  const interpolatedMessage = useMemo(() => {
    let updatedMessage = formData.message

    if (formData.include_view_link) {
      updatedMessage = updatedMessage.replace("[View Estimate]", viewLink || "View link unavailable")
    } else {
      updatedMessage = updatedMessage.replace("[View Estimate]", "(View link not included)")
    }

    if (formData.include_pdf_link) {
      updatedMessage = updatedMessage.replace("[Download Estimate PDF]", pdfLink || "PDF link unavailable")
    } else {
      updatedMessage = updatedMessage.replace("[Download Estimate PDF]", "(PDF link not included)")
    }

    return updatedMessage
  }, [formData.message, formData.include_pdf_link, formData.include_view_link, pdfLink, viewLink])

  const handleCopy = async (value: string, type: "view" | "pdf") => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedLink(type)
      setTimeout(() => setCopiedLink(null), 2000)
      toast({
        title: "Link copied",
        description: type === "view" ? "View link copied to clipboard" : "PDF link copied to clipboard"
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Could not copy the link. Please copy manually."
      })
    }
  }

  const handleSendEmail = async () => {
    if (!formData.recipient_email.trim()) {
      toast({
        variant: "destructive",
        title: "Email Required",
        description: "Please enter a valid email address"
      })
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/send-estimate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          estimate_id: estimateId,
          client_email: formData.recipient_email,
          client_name: formData.recipient_name,
          subject: formData.subject,
          message: interpolatedMessage,
          include_estimate_details: formData.include_details
        }),
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Email Sent",
          description: "Estimate has been sent to the client successfully"
        })
        setLastSentAt(new Date().toISOString())
        setOpen(false)
        onEmailSent?.()
      } else {
        throw new Error(result.error || 'Failed to send email')
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to send email"
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Mail className="h-4 w-4 mr-2" />
          Email to Client
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Send Estimate to Client</DialogTitle>
          <DialogDescription>
            Send estimate {jcrNumber} to the client via email
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6">
          {lastSentAt && (
            <Card className="border-green-200 bg-green-50/60">
              <CardHeader className="py-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Last email sent {new Date(lastSentAt).toLocaleString()}
                </CardTitle>
              </CardHeader>
            </Card>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="recipient_name">Client Name</Label>
              <Input
                id="recipient_name"
                value={formData.recipient_name}
                onChange={(e) => setFormData({...formData, recipient_name: e.target.value})}
                placeholder="Client Name"
              />
            </div>
            <div>
              <Label htmlFor="recipient_email">Client Email *</Label>
              <Input
                id="recipient_email"
                type="email"
                value={formData.recipient_email}
                onChange={(e) => setFormData({...formData, recipient_email: e.target.value})}
                placeholder="client@example.com"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="subject">Email Subject</Label>
            <Input
              id="subject"
              value={formData.subject}
              onChange={(e) => setFormData({...formData, subject: e.target.value})}
              placeholder="Email subject"
            />
          </div>

          <div>
            <Label htmlFor="message">Message</Label>
            <Textarea
              id="message"
              value={formData.message}
              onChange={(e) => setFormData({...formData, message: e.target.value})}
              placeholder="Your message to the client..."
              rows={6}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <LinkIcon className="h-4 w-4 text-primary" />
                  Client Links
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="space-y-1">
                  <Label className="text-xs uppercase tracking-wide">View Page</Label>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" className="w-full justify-start font-normal" onClick={() => viewLink && window.open(viewLink, "_blank")}> 
                      <LinkIcon className="h-4 w-4 mr-2" />
                      {viewLink || "Unavailable"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => viewLink && handleCopy(viewLink, "view")}
                      disabled={!viewLink}
                      aria-label="Copy view link"
                    >
                      {copiedLink === "view" ? <ClipboardCheck className="h-4 w-4 text-emerald-600" /> : <Clipboard className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs uppercase tracking-wide">PDF Download</Label>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" className="w-full justify-start font-normal" onClick={() => pdfLink && window.open(pdfLink, "_blank")}>
                      <FileDown className="h-4 w-4 mr-2" />
                      {pdfLink || "Unavailable"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => pdfLink && handleCopy(pdfLink, "pdf")}
                      disabled={!pdfLink}
                      aria-label="Copy PDF link"
                    >
                      {copiedLink === "pdf" ? <ClipboardCheck className="h-4 w-4 text-emerald-600" /> : <Clipboard className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Send className="h-4 w-4 text-primary" />
                  Delivery Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Include estimate breakdown</p>
                    <p className="text-xs text-muted-foreground">Adds JCR items, costs, totals to the email body.</p>
                  </div>
                  <Switch
                    checked={formData.include_details}
                    onCheckedChange={(checked) => setFormData({ ...formData, include_details: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Insert view link</p>
                    <p className="text-xs text-muted-foreground">Clients can open the estimate in the portal.</p>
                  </div>
                  <Switch
                    checked={formData.include_view_link}
                    onCheckedChange={(checked) => setFormData({ ...formData, include_view_link: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Insert PDF link</p>
                    <p className="text-xs text-muted-foreground">Includes direct download link in the email.</p>
                  </div>
                  <Switch
                    checked={formData.include_pdf_link}
                    onCheckedChange={(checked) => setFormData({ ...formData, include_pdf_link: checked })}
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="justify-start text-xs"
                  onClick={() => {
                    setFormData((prev) => ({
                      ...prev,
                      message: `Dear ${clientName},

Please find below your service estimate for the pest control services requested.

We have carefully prepared this estimate based on your specific requirements and our professional assessment of the work needed.

You can view your estimate online here:

[View Estimate]

Download a PDF copy here:

[Download Estimate PDF]

If any information needs to be updated, reply to this email and our team will assist immediately.

Thank you for considering our services.`
                    }))
                    toast({ title: "Template loaded", description: "Default message refreshed" })
                  }}
                >
                  <RefreshCcw className="h-3.5 w-3.5 mr-2" />
                  Reset to default copy
                </Button>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-slate-50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Email Preview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p className="whitespace-pre-line bg-white border rounded-md p-4 text-slate-700 max-h-64 overflow-y-auto">
                {interpolatedMessage}
              </p>
              <p className="text-xs text-muted-foreground">
                Preview reflects the exact message sent to the client, including selected links.
              </p>
            </CardContent>
          </Card>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSendEmail} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Send Email
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
