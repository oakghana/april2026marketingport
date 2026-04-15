"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Mail, MessageSquare, AlertCircle, Send, Filter } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"

interface Invoice {
  id: number
  invoice_number: string
  total_amount: number
  due_date: string
  status: string
  daysOverdue: number
  outstandingAmount: number
  totalPaid: number
  client: {
    id: number
    name: string
    email: string
    phone: string
    address?: string
  }
}

export default function PaymentRemindersPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [selectedInvoices, setSelectedInvoices] = useState<number[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [showDialog, setShowDialog] = useState(false)
  const [reminderType, setReminderType] = useState<"email" | "sms">("email")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const { toast } = useToast()
  const { user } = useAuth()

  // Check if user is head office accounts (can send reminders)
  const isHeadOfficeAccounts = user?.role_name === "accounts" || user?.role_name === "accounts-head-office" || user?.role_name === "admin" || user?.role_name === "director"
  const isRegionalAccounts = user?.role_name === "regional-accounts"
  const userLocationId = user?.location_id
  const userLocationName = (user as any)?.location?.name || ""
  
  // Regional accounts cannot send reminders, only Head Office can
  const canSendReminders = isHeadOfficeAccounts

  useEffect(() => {
    fetchOverdueInvoices()
  }, [filterStatus])

  const fetchOverdueInvoices = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (filterStatus !== "all") {
        params.append("status", filterStatus)
      }
      const res = await fetch(`/api/invoices/overdue?${params}`)
      if (!res.ok) {
        let errorMessage = "Failed to fetch invoices"
        try {
          const errorData = await res.json()
          errorMessage = errorData.error || errorMessage
          
          // If it's a database permission error, provide helpful message
          if (errorMessage.includes("permission denied")) {
            errorMessage = "Database permissions not configured. Please run RLS setup scripts in Supabase."
          }
        } catch {
          errorMessage = res.statusText || errorMessage
        }
        throw new Error(errorMessage)
      }
      const data = await res.json()
      setInvoices(data.invoices || [])
    } catch (error) {
      console.error("[v0] Error fetching invoices:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to fetch overdue invoices",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedInvoices(invoices.map((inv) => inv.id))
    } else {
      setSelectedInvoices([])
    }
  }

  const handleSelectInvoice = (invoiceId: number, checked: boolean) => {
    if (checked) {
      setSelectedInvoices([...selectedInvoices, invoiceId])
    } else {
      setSelectedInvoices(selectedInvoices.filter((id) => id !== invoiceId))
    }
  }

  const handleSendReminders = () => {
    if (!canSendReminders) {
      toast({
        title: "Permission Denied",
        description: "Only Head Office accounts can send payment reminders. Regional accounts can only view overdue invoices.",
        variant: "destructive",
      })
      return
    }
    
    if (selectedInvoices.length === 0) {
      toast({
        title: "No invoices selected",
        description: "Please select at least one invoice to send reminders",
        variant: "destructive",
      })
      return
    }
    setShowDialog(true)
  }

  const confirmSendReminders = async () => {
    try {
      setSending(true)
      const res = await fetch("/api/payment-reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceIds: selectedInvoices,
          reminderType,
          subject,
          message,
        }),
      })

      if (!res.ok) throw new Error("Failed to send reminders")

      const data = await res.json()
      toast({
        title: "Success",
        description: data.message || "Reminders sent successfully",
      })

      setShowDialog(false)
      setSelectedInvoices([])
      setSubject("")
      setMessage("")
      fetchOverdueInvoices()
    } catch (error) {
      console.error("[v0] Error sending reminders:", error)
      toast({
        title: "Error",
        description: "Failed to send reminders",
        variant: "destructive",
      })
    } finally {
      setSending(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pending: "secondary",
      overdue: "destructive",
      paid: "default",
    }
    return <Badge variant={variants[status] || "outline"}>{status}</Badge>
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-GH", {
      style: "currency",
      currency: "GHS",
    }).format(amount)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading overdue invoices...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {!canSendReminders && isRegionalAccounts && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
              <div>
                <h3 className="font-semibold text-amber-900">Regional Accounts - View Only Mode</h3>
                <p className="text-sm text-amber-700 mt-1">
                  You can view overdue invoices for your location ({userLocationName}), but only Head Office Accounts can send payment reminders. 
                  Contact Head Office Accounts if you need to send reminders to clients.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payment Reminders</h1>
          <p className="text-muted-foreground">
            {canSendReminders 
              ? "Send email or SMS reminders to clients with overdue payments"
              : `Regional Accounts (${userLocationName}) - View only. Contact Head Office Accounts to send reminders.`
            }
          </p>
        </div>
        {canSendReminders && (
          <Button onClick={handleSendReminders} disabled={selectedInvoices.length === 0}>
            <Send className="mr-2 h-4 w-4" />
            Send Reminders ({selectedInvoices.length})
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Overdue</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{invoices.length}</div>
            <p className="text-xs text-muted-foreground">Invoices with outstanding payments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Outstanding Amount</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(invoices.reduce((sum, inv) => sum + inv.outstandingAmount, 0))}
            </div>
            <p className="text-xs text-muted-foreground">Total amount pending</p>
          </CardContent>
        </Card>

        {canSendReminders && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Selected</CardTitle>
              <Mail className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{selectedInvoices.length}</div>
              <p className="text-xs text-muted-foreground">Invoices selected for reminders</p>
            </CardContent>
          </Card>
        )}
        
        {!canSendReminders && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Your Location</CardTitle>
              <AlertCircle className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold">{userLocationName}</div>
              <p className="text-xs text-muted-foreground">Regional Accounts - View Only</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1">
              <Label>Status</Label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Invoices</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Invoices Table */}
      <Card>
        <CardHeader>
          <CardTitle>Overdue Invoices</CardTitle>
          <CardDescription>Select invoices to send payment reminders</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  {canSendReminders && (
                    <Checkbox
                      checked={selectedInvoices.length === invoices.length && invoices.length > 0}
                      onCheckedChange={handleSelectAll}
                    />
                  )}
                </TableHead>
                <TableHead>Invoice #</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Days Overdue</TableHead>
                <TableHead>Total Amount</TableHead>
                <TableHead>Outstanding</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    No overdue invoices found
                  </TableCell>
                </TableRow>
              ) : (
                invoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell>
                      {canSendReminders && (
                        <Checkbox
                          checked={selectedInvoices.includes(invoice.id)}
                          onCheckedChange={(checked) => handleSelectInvoice(invoice.id, checked as boolean)}
                        />
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{invoice.invoice_number}</TableCell>
                    <TableCell>{invoice.client?.name || "N/A"}</TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div>{invoice.client?.email || "No email"}</div>
                        <div className="text-muted-foreground">{invoice.client?.phone || "No phone"}</div>
                      </div>
                    </TableCell>
                    <TableCell>{new Date(invoice.due_date).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge variant={invoice.daysOverdue > 30 ? "destructive" : "secondary"}>
                        {invoice.daysOverdue} days
                      </Badge>
                    </TableCell>
                    <TableCell>{formatCurrency(invoice.total_amount)}</TableCell>
                    <TableCell className="font-semibold text-destructive">
                      {formatCurrency(invoice.outstandingAmount)}
                    </TableCell>
                    <TableCell>{getStatusBadge(invoice.status)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Send Reminder Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Send Payment Reminders</DialogTitle>
            <DialogDescription>
              Compose your reminder message for {selectedInvoices.length} selected invoice(s)
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Reminder Type</Label>
              <Select value={reminderType} onValueChange={(value: any) => setReminderType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      Email
                    </div>
                  </SelectItem>
                  <SelectItem value="sms">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4" />
                      SMS
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {reminderType === "email" && (
              <div className="space-y-2">
                <Label>Subject</Label>
                <Input
                  placeholder="Payment Reminder - Invoice Overdue"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label>Message</Label>
              <Textarea
                placeholder="Enter your reminder message here..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={6}
              />
              <p className="text-xs text-muted-foreground">
                Note: SMTP and Twilio settings must be configured in System Settings by the administrator
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)} disabled={sending}>
              Cancel
            </Button>
            <Button onClick={confirmSendReminders} disabled={sending}>
              {sending ? "Sending..." : "Send Reminders"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
