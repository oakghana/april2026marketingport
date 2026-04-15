"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"
import { Send, Save } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"

export default function NewCommunicationPage() {
  const { toast } = useToast()
  const router = useRouter()
  const [communicationType, setCommunicationType] = useState("email")

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    toast({
      title: "Message Sent",
      description: "Your message has been sent successfully.",
    })
    router.push("/dashboard/communications")
  }

  const handleSaveDraft = () => {
    toast({
      title: "Draft Saved",
      description: "Your message has been saved as a draft.",
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">New Communication</h1>
        <p className="text-muted-foreground">Send emails or SMS to clients and staff</p>
      </div>

      <form onSubmit={handleSend}>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Communication Type</CardTitle>
              <CardDescription>Choose how you want to communicate</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={communicationType} onValueChange={setCommunicationType}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="email">Email</TabsTrigger>
                  <TabsTrigger value="sms">SMS</TabsTrigger>
                </TabsList>

                <TabsContent value="email" className="space-y-4 mt-4">
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="emailRecipient">Recipient Type *</Label>
                      <Select required>
                        <SelectTrigger>
                          <SelectValue placeholder="Select recipient type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="individual">Individual</SelectItem>
                          <SelectItem value="group">Group</SelectItem>
                          <SelectItem value="all_clients">All Clients</SelectItem>
                          <SelectItem value="all_staff">All Staff</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="emailTo">To *</Label>
                      <Input id="emailTo" type="email" placeholder="recipient@example.com" required />
                      <p className="text-xs text-muted-foreground mt-1">
                        For multiple recipients, separate with commas
                      </p>
                    </div>

                    <div>
                      <Label htmlFor="emailCc">CC</Label>
                      <Input id="emailCc" type="email" placeholder="cc@example.com" />
                    </div>

                    <div>
                      <Label htmlFor="emailSubject">Subject *</Label>
                      <Input id="emailSubject" placeholder="Enter email subject" required />
                    </div>

                    <div>
                      <Label htmlFor="emailBody">Message *</Label>
                      <Textarea id="emailBody" rows={10} placeholder="Type your message here..." required />
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox id="attachInvoice" />
                      <Label htmlFor="attachInvoice" className="text-sm font-normal">
                        Attach related invoice or document
                      </Label>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="sms" className="space-y-4 mt-4">
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="smsRecipient">Recipient Type *</Label>
                      <Select required>
                        <SelectTrigger>
                          <SelectValue placeholder="Select recipient type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="individual">Individual</SelectItem>
                          <SelectItem value="group">Group</SelectItem>
                          <SelectItem value="all_clients">All Clients</SelectItem>
                          <SelectItem value="all_staff">All Staff</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="smsTo">Phone Number *</Label>
                      <Input id="smsTo" type="tel" placeholder="+233 XX XXX XXXX" required />
                      <p className="text-xs text-muted-foreground mt-1">
                        For multiple recipients, separate with commas
                      </p>
                    </div>

                    <div>
                      <Label htmlFor="smsBody">Message *</Label>
                      <Textarea
                        id="smsBody"
                        rows={6}
                        placeholder="Type your SMS message here..."
                        maxLength={160}
                        required
                      />
                      <p className="text-xs text-muted-foreground mt-1">Maximum 160 characters</p>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery Options</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="sendTime">Send Time</Label>
                <Select defaultValue="now">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="now">Send Now</SelectItem>
                    <SelectItem value="schedule">Schedule for Later</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="priority">Priority</Label>
                <Select defaultValue="normal">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-4 justify-end">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="button" variant="outline" onClick={handleSaveDraft}>
              <Save className="mr-2 h-4 w-4" />
              Save Draft
            </Button>
            <Button type="submit">
              <Send className="mr-2 h-4 w-4" />
              Send Message
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
