"use client"

import { useState, useEffect } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Mail, MessageSquare, Send, Plus, Search, Loader2 } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"

interface Communication {
  id: string
  type: string
  subject: string
  recipient_email: string
  recipient_phone?: string
  recipient_name: string
  message_body: string
  status: string
  sent_at: string
  opened_at?: string
  reference_type?: string
  reference_id?: string
  smtp_message_id?: string
  sent_by?: string
  sender?: {
    first_name: string
    last_name: string
    full_name: string
  }
}

interface Campaign {
  id: string
  name: string
  description: string
  type: string
  status: string
  recipient_count: number
  sent_count: number
  opened_count: number
  scheduled_for?: string
  created_at: string
  created_by?: string
  sender?: {
    first_name: string
    last_name: string
    full_name: string
  }
}

export default function CommunicationsPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [communications, setCommunications] = useState<Communication[]>([])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ totalSent: 0, activeCampaigns: 0, openRate: 0 })
  const { toast } = useToast()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [messagesResponse, campaignsResponse] = await Promise.all([
        fetch('/api/communications?type=messages'),
        fetch('/api/communications?type=campaigns')
      ])

      if (messagesResponse.ok && campaignsResponse.ok) {
        const messagesResult = await messagesResponse.json()
        const campaignsResult = await campaignsResponse.json()
        
        if (messagesResult.success) {
          setCommunications(messagesResult.data)
          
          // Calculate stats
          const totalSent = messagesResult.data.filter((c: Communication) => c.status === 'sent').length
          const opened = messagesResult.data.filter((c: Communication) => c.opened_at).length
          const openRate = totalSent > 0 ? (opened / totalSent) * 100 : 0
          
          setStats(prev => ({ ...prev, totalSent, openRate }))
        }
        
        if (campaignsResult.success) {
          setCampaigns(campaignsResult.data)
          const activeCampaigns = campaignsResult.data.filter((c: Campaign) => 
            c.status === 'active' || c.status === 'scheduled'
          ).length
          setStats(prev => ({ ...prev, activeCampaigns }))
        }
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load communications data"
      })
    } finally {
      setLoading(false)
    }
  }

  const filteredCommunications = communications.filter(
    (comm) =>
      (comm.subject && comm.subject.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (comm.recipient_email && comm.recipient_email.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (comm.recipient_phone && comm.recipient_phone.includes(searchTerm)) ||
      (comm.recipient_name && comm.recipient_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (comm.message_body && comm.message_body.toLowerCase().includes(searchTerm.toLowerCase())),
  )

  const filteredCampaigns = campaigns.filter((campaign) =>
    campaign.name.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const getStatusColor = (status: string) => {
    switch (status) {
      case "sent":
        return "bg-green-500"
      case "pending":
        return "bg-yellow-500"
      case "failed":
        return "bg-red-500"
      case "draft":
        return "bg-gray-500"
      case "active":
        return "bg-blue-500"
      case "completed":
        return "bg-green-500"
      case "scheduled":
        return "bg-purple-500"
      default:
        return "bg-gray-500"
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Communications</h1>
          <p className="text-muted-foreground">Manage emails, SMS, and marketing campaigns</p>
        </div>
        <Link href="/dashboard/communications/new">
          <Button className="bg-primary hover:bg-primary/90">
            <Plus className="mr-2 h-4 w-4" />
            New Communication
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sent</CardTitle>
            <Mail className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.totalSent.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Communications sent</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Campaigns</CardTitle>
            <Send className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.activeCampaigns}</div>
            <p className="text-xs text-muted-foreground">Running campaigns</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Rate</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? <Loader2 className="h-6 w-6 animate-spin" /> : `${stats.openRate.toFixed(1)}%`}</div>
            <p className="text-xs text-muted-foreground">Email open rate</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">All Communications</TabsTrigger>
          <TabsTrigger value="email">Emails</TabsTrigger>
          <TabsTrigger value="sms">SMS</TabsTrigger>
          <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search all communications..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : filteredCommunications.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No communications found</p>
                  </div>
                ) : (
                  filteredCommunications.map((comm) => (
                    <Card key={comm.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-3">
                              {comm.type === "email" ? (
                                <Mail className="h-5 w-5 text-blue-500" />
                              ) : (
                                <MessageSquare className="h-5 w-5 text-green-500" />
                              )}
                              <div className="flex-1">
                                <h3 className="font-semibold text-lg">
                                  {comm.type === "email" ? comm.subject || "(No Subject)" : "SMS Message"}
                                </h3>
                                <p className="text-sm text-muted-foreground">
                                  {comm.type === "email" 
                                    ? (comm.recipient_name || comm.recipient_email)
                                    : `${comm.recipient_name || "Unknown"} - ${comm.recipient_phone}`
                                  }
                                </p>
                                {comm.type === "sms" && (
                                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                                    {comm.message_body}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-4 text-sm">
                              <div>
                                <span className="text-muted-foreground">Type: </span>
                                <Badge variant="outline" className={comm.type === "email" ? "border-blue-500 text-blue-500" : "border-green-500 text-green-500"}>
                                  {comm.type === "email" ? "📧 Email" : "📱 SMS"}
                                </Badge>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Sent: </span>
                                <span className="font-medium">{new Date(comm.sent_at).toLocaleString()}</span>
                              </div>
                              {comm.opened_at && (
                                <div>
                                  <span className="text-muted-foreground">Opened: </span>
                                  <span className="font-medium">{new Date(comm.opened_at).toLocaleString()}</span>
                                </div>
                              )}
                              {comm.reference_type && (
                                <div>
                                  <span className="text-muted-foreground">Related to: </span>
                                  <span className="font-medium capitalize">{comm.reference_type}</span>
                                </div>
                              )}
                              {comm.sender && (
                                <div>
                                  <span className="text-muted-foreground">Sent by: </span>
                                  <span className="font-medium">
                                    {comm.sender.full_name || `${comm.sender.first_name} ${comm.sender.last_name}`}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge className={getStatusColor(comm.status)}>{comm.status.toUpperCase()}</Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="email" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search emails..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : filteredCommunications.filter(c => c.type === 'email').length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No emails found</p>
                  </div>
                ) : (
                  filteredCommunications.filter(c => c.type === 'email').map((comm) => (
                    <Card key={comm.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-3">
                              <Mail className="h-5 w-5 text-blue-500" />
                              <div className="flex-1">
                                <h3 className="font-semibold text-lg">
                                  {comm.subject || "(No Subject)"}
                                </h3>
                                <p className="text-sm text-muted-foreground">
                                  {comm.recipient_name || comm.recipient_email}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-4 text-sm">
                              <div>
                                <span className="text-muted-foreground">Sent: </span>
                                <span className="font-medium">{new Date(comm.sent_at).toLocaleString()}</span>
                              </div>
                              {comm.opened_at && (
                                <div>
                                  <span className="text-muted-foreground">Opened: </span>
                                  <span className="font-medium">{new Date(comm.opened_at).toLocaleString()}</span>
                                </div>
                              )}
                              {comm.reference_type && (
                                <div>
                                  <span className="text-muted-foreground">Related to: </span>
                                  <span className="font-medium capitalize">{comm.reference_type}</span>
                                </div>
                              )}
                              {comm.sender && (
                                <div>
                                  <span className="text-muted-foreground">Sent by: </span>
                                  <span className="font-medium">
                                    {comm.sender.full_name || `${comm.sender.first_name} ${comm.sender.last_name}`}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge className={getStatusColor(comm.status)}>{comm.status.toUpperCase()}</Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sms" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search SMS..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : filteredCommunications.filter(c => c.type === 'sms').length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No SMS messages found</p>
                  </div>
                ) : (
                  filteredCommunications.filter(c => c.type === 'sms').map((comm) => (
                    <Card key={comm.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-3">
                              <MessageSquare className="h-5 w-5 text-green-500" />
                              <div className="flex-1">
                                <h3 className="font-semibold text-lg">SMS Message</h3>
                                <p className="text-sm text-muted-foreground">
                                  {comm.recipient_name || "Unknown"} - {comm.recipient_phone}
                                </p>
                                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                                  {comm.message_body}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-4 text-sm">
                              <div>
                                <span className="text-muted-foreground">Sent: </span>
                                <span className="font-medium">{new Date(comm.sent_at).toLocaleString()}</span>
                              </div>
                              {comm.reference_type && (
                                <div>
                                  <span className="text-muted-foreground">Related to: </span>
                                  <span className="font-medium capitalize">{comm.reference_type}</span>
                                </div>
                              )}
                              {comm.sender && (
                                <div>
                                  <span className="text-muted-foreground">Sent by: </span>
                                  <span className="font-medium">
                                    {comm.sender.full_name || `${comm.sender.first_name} ${comm.sender.last_name}`}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge className={getStatusColor(comm.status)}>{comm.status.toUpperCase()}</Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="campaigns" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Marketing Campaigns</CardTitle>
                <Link href="/dashboard/communications/campaigns/new">
                  <Button variant="outline" size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    New Campaign
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : filteredCampaigns.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Send className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No campaigns found</p>
                  </div>
                ) : (
                  filteredCampaigns.map((campaign) => (
                    <Card key={campaign.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                          <div className="flex-1 space-y-2">
                            <div>
                              <h3 className="font-semibold text-lg">{campaign.name}</h3>
                              <p className="text-sm text-muted-foreground">{campaign.description}</p>
                            </div>
                            <div className="flex flex-wrap gap-4 text-sm">
                              <div>
                                <span className="text-muted-foreground">Type: </span>
                                <span className="font-medium capitalize">{campaign.type}</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Recipients: </span>
                                <span className="font-medium">{campaign.recipient_count}</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Sent: </span>
                                <span className="font-medium">{campaign.sent_count}</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Opens: </span>
                                <span className="font-medium">{campaign.opened_count}</span>
                              </div>
                              {campaign.scheduled_for && (
                                <div>
                                  <span className="text-muted-foreground">Scheduled: </span>
                                  <span className="font-medium">{new Date(campaign.scheduled_for).toLocaleString()}</span>
                                </div>
                              )}
                              {campaign.sender && (
                                <div>
                                  <span className="text-muted-foreground">Created by: </span>
                                  <span className="font-medium">
                                    {campaign.sender.full_name || `${campaign.sender.first_name} ${campaign.sender.last_name}`}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge className={getStatusColor(campaign.status)}>{campaign.status.toUpperCase()}</Badge>
                            <Button variant="outline" size="sm">
                              View Campaign
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
