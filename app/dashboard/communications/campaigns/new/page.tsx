"use client"

import type React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"
import { Send, Save } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"

export default function NewCampaignPage() {
  const { toast } = useToast()
  const router = useRouter()

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault()
    toast({
      title: "Campaign Launched",
      description: "Your marketing campaign has been launched successfully.",
    })
    router.push("/dashboard/communications")
  }

  const handleSaveDraft = () => {
    toast({
      title: "Campaign Saved",
      description: "Your campaign has been saved as a draft.",
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">New Marketing Campaign</h1>
        <p className="text-muted-foreground">Create and launch a new marketing campaign</p>
      </div>

      <form onSubmit={handleLaunch}>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Campaign Details</CardTitle>
              <CardDescription>Basic information about your campaign</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="campaignName">Campaign Name *</Label>
                <Input id="campaignName" placeholder="e.g., Q4 Service Promotion" required />
              </div>

              <div>
                <Label htmlFor="campaignDescription">Description</Label>
                <Textarea id="campaignDescription" rows={3} placeholder="Brief description of the campaign..." />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="campaignType">Campaign Type *</Label>
                  <Select required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="email">Email Campaign</SelectItem>
                      <SelectItem value="sms">SMS Campaign</SelectItem>
                      <SelectItem value="mixed">Mixed (Email + SMS)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="campaignCategory">Category</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="promotional">Promotional</SelectItem>
                      <SelectItem value="informational">Informational</SelectItem>
                      <SelectItem value="seasonal">Seasonal</SelectItem>
                      <SelectItem value="follow_up">Follow-up</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Target Audience</CardTitle>
              <CardDescription>Define who will receive this campaign</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="audienceType">Audience Type *</Label>
                <Select required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select audience" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all_clients">All Clients</SelectItem>
                    <SelectItem value="active_clients">Active Clients</SelectItem>
                    <SelectItem value="inactive_clients">Inactive Clients</SelectItem>
                    <SelectItem value="custom">Custom List</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Filter by Service Type</Label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox id="pest" />
                    <Label htmlFor="pest" className="text-sm font-normal">
                      Pest Control Services
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="fumigation" />
                    <Label htmlFor="fumigation" className="text-sm font-normal">
                      Fumigation Services
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="termite" />
                    <Label htmlFor="termite" className="text-sm font-normal">
                      Termite Control
                    </Label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Campaign Content</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="subject">Subject Line *</Label>
                <Input id="subject" placeholder="Enter compelling subject line" required />
              </div>

              <div>
                <Label htmlFor="content">Message Content *</Label>
                <Textarea id="content" rows={10} placeholder="Write your campaign message..." required />
              </div>

              <div>
                <Label htmlFor="callToAction">Call to Action</Label>
                <Input id="callToAction" placeholder="e.g., Book Now, Learn More, Contact Us" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Schedule & Launch</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="launchTime">Launch Time *</Label>
                <Select defaultValue="now" required>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="now">Launch Immediately</SelectItem>
                    <SelectItem value="schedule">Schedule for Later</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="scheduleDate">Schedule Date</Label>
                  <Input id="scheduleDate" type="date" />
                </div>
                <div>
                  <Label htmlFor="scheduleTime">Schedule Time</Label>
                  <Input id="scheduleTime" type="time" />
                </div>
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
              Launch Campaign
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
