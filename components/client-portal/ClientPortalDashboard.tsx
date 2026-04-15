"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Download, 
  Eye, 
  FileText, 
  Receipt, 
  CreditCard, 
  Bell, 
  Calendar,
  DollarSign,
  Loader2,
  AlertCircle
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"

interface ClientNotification {
  id: string
  notification_type: 'estimate' | 'invoice' | 'payment' | 'receipt'
  document_title: string
  document_url?: string
  related_number: string
  amount: number
  status: 'unread' | 'read' | 'downloaded'
  priority: 'low' | 'normal' | 'high' | 'urgent'
  message: string
  created_at: string
  read_at?: string
  downloaded_at?: string
  expires_at?: string
}

interface ClientPortalDashboardProps {
  clientEmail: string
  clientName: string
}

export default function ClientPortalDashboard({ clientEmail, clientName }: ClientPortalDashboardProps) {
  const [notifications, setNotifications] = useState<ClientNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all')
  const { toast } = useToast()

  useEffect(() => {
    fetchNotifications()
  }, [clientEmail])

  const fetchNotifications = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/client-portal/notifications?client_email=${encodeURIComponent(clientEmail)}`)
      const result = await response.json()

      if (result.success) {
        setNotifications(result.data || [])
      } else {
        throw new Error(result.error || 'Failed to fetch notifications')
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load notifications"
      })
    } finally {
      setLoading(false)
    }
  }

  const markAsRead = async (notificationId: string) => {
    try {
      await fetch(`/api/client-portal/notifications/${notificationId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_email: clientEmail,
          action: 'mark_read'
        })
      })

      setNotifications(prev =>
        prev.map(notif =>
          notif.id === notificationId
            ? { ...notif, status: 'read' as const, read_at: new Date().toISOString() }
            : notif
        )
      )
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }

  const downloadDocument = async (notification: ClientNotification) => {
    try {
      if (notification.status === 'unread') {
        await markAsRead(notification.id)
      }

      const response = await fetch(
        `/api/client-portal/notifications/${notification.id}?client_email=${encodeURIComponent(clientEmail)}`
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Download failed')
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${notification.document_title}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      // Update status to downloaded
      setNotifications(prev =>
        prev.map(notif =>
          notif.id === notification.id
            ? { ...notif, status: 'downloaded' as const, downloaded_at: new Date().toISOString() }
            : notif
        )
      )

      toast({
        title: "Download Complete",
        description: `${notification.document_title} has been downloaded`
      })

    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Download Failed",
        description: error.message || "Failed to download document"
      })
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'estimate': return <FileText className="h-4 w-4" />
      case 'invoice': return <Receipt className="h-4 w-4" />
      case 'payment': return <CreditCard className="h-4 w-4" />
      default: return <Bell className="h-4 w-4" />
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'estimate': return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'invoice': return 'bg-orange-100 text-orange-800 border-orange-200'
      case 'payment': return 'bg-green-100 text-green-800 border-green-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800 border-red-200'
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200'
      case 'normal': return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'low': return 'bg-gray-100 text-gray-800 border-gray-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const filterNotifications = (type: string) => {
    if (type === 'all') return notifications
    return notifications.filter(n => n.notification_type === type)
  }

  const unreadCount = notifications.filter(n => n.status === 'unread').length

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-muted-foreground">Loading your documents...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Welcome, {clientName}!</h1>
          <p className="text-muted-foreground">
            Your documents and notifications are ready for download
          </p>
        </div>
        {unreadCount > 0 && (
          <Badge variant="destructive" className="text-sm">
            {unreadCount} new notification{unreadCount === 1 ? '' : 's'}
          </Badge>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="flex items-center p-6">
            <FileText className="h-8 w-8 text-blue-500 mr-4" />
            <div>
              <p className="text-sm font-medium text-muted-foreground">Estimates</p>
              <p className="text-2xl font-bold">{notifications.filter(n => n.notification_type === 'estimate').length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center p-6">
            <Receipt className="h-8 w-8 text-orange-500 mr-4" />
            <div>
              <p className="text-sm font-medium text-muted-foreground">Invoices</p>
              <p className="text-2xl font-bold">{notifications.filter(n => n.notification_type === 'invoice').length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center p-6">
            <CreditCard className="h-8 w-8 text-green-500 mr-4" />
            <div>
              <p className="text-sm font-medium text-muted-foreground">Payments</p>
              <p className="text-2xl font-bold">{notifications.filter(n => n.notification_type === 'payment').length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center p-6">
            <Bell className="h-8 w-8 text-red-500 mr-4" />
            <div>
              <p className="text-sm font-medium text-muted-foreground">Unread</p>
              <p className="text-2xl font-bold">{unreadCount}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Document Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="all">All Documents</TabsTrigger>
          <TabsTrigger value="estimate">Estimates</TabsTrigger>
          <TabsTrigger value="invoice">Invoices</TabsTrigger>
          <TabsTrigger value="payment">Payments</TabsTrigger>
          <TabsTrigger value="unread">Unread ({unreadCount})</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <DocumentList 
            notifications={filterNotifications('all')} 
            onDownload={downloadDocument}
            onMarkRead={markAsRead}
            getTypeIcon={getTypeIcon}
            getTypeColor={getTypeColor}
            getPriorityColor={getPriorityColor}
          />
        </TabsContent>

        <TabsContent value="estimate" className="space-y-4">
          <DocumentList 
            notifications={filterNotifications('estimate')} 
            onDownload={downloadDocument}
            onMarkRead={markAsRead}
            getTypeIcon={getTypeIcon}
            getTypeColor={getTypeColor}
            getPriorityColor={getPriorityColor}
          />
        </TabsContent>

        <TabsContent value="invoice" className="space-y-4">
          <DocumentList 
            notifications={filterNotifications('invoice')} 
            onDownload={downloadDocument}
            onMarkRead={markAsRead}
            getTypeIcon={getTypeIcon}
            getTypeColor={getTypeColor}
            getPriorityColor={getPriorityColor}
          />
        </TabsContent>

        <TabsContent value="payment" className="space-y-4">
          <DocumentList 
            notifications={filterNotifications('payment')} 
            onDownload={downloadDocument}
            onMarkRead={markAsRead}
            getTypeIcon={getTypeIcon}
            getTypeColor={getTypeColor}
            getPriorityColor={getPriorityColor}
          />
        </TabsContent>

        <TabsContent value="unread" className="space-y-4">
          <DocumentList 
            notifications={notifications.filter(n => n.status === 'unread')} 
            onDownload={downloadDocument}
            onMarkRead={markAsRead}
            getTypeIcon={getTypeIcon}
            getTypeColor={getTypeColor}
            getPriorityColor={getPriorityColor}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}

interface DocumentListProps {
  notifications: ClientNotification[]
  onDownload: (notification: ClientNotification) => void
  onMarkRead: (id: string) => void
  getTypeIcon: (type: string) => JSX.Element
  getTypeColor: (type: string) => string
  getPriorityColor: (priority: string) => string
}

function DocumentList({ 
  notifications, 
  onDownload, 
  onMarkRead, 
  getTypeIcon, 
  getTypeColor, 
  getPriorityColor 
}: DocumentListProps) {
  if (notifications.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <FileText className="h-16 w-16 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Documents Found</h3>
          <p className="text-muted-foreground text-center">
            You don't have any documents in this category yet.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {notifications.map((notification) => (
        <Card key={notification.id} className={notification.status === 'unread' ? 'border-l-4 border-l-blue-500' : ''}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {getTypeIcon(notification.notification_type)}
                <div>
                  <CardTitle className="text-lg">{notification.document_title}</CardTitle>
                  <p className="text-sm text-muted-foreground">{notification.related_number}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Badge className={getTypeColor(notification.notification_type)}>
                  {notification.notification_type}
                </Badge>
                {notification.priority !== 'normal' && (
                  <Badge className={getPriorityColor(notification.priority)}>
                    {notification.priority}
                  </Badge>
                )}
                <Badge variant={notification.status === 'unread' ? 'destructive' : 'secondary'}>
                  {notification.status}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-4">
              <p className="text-muted-foreground">{notification.message}</p>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-6 text-sm text-muted-foreground">
                  <span className="flex items-center">
                    <DollarSign className="h-4 w-4 mr-1" />
                    GHS {notification.amount.toFixed(2)}
                  </span>
                  <span className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    {format(new Date(notification.created_at), 'MMM d, yyyy')}
                  </span>
                  {notification.expires_at && (
                    <span className="flex items-center text-amber-600">
                      <AlertCircle className="h-4 w-4 mr-1" />
                      Expires {format(new Date(notification.expires_at), 'MMM d, yyyy')}
                    </span>
                  )}
                </div>
                
                <div className="flex space-x-2">
                  {notification.status === 'unread' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onMarkRead(notification.id)}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Mark as Read
                    </Button>
                  )}
                  <Button
                    onClick={() => onDownload(notification)}
                    size="sm"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download PDF
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
