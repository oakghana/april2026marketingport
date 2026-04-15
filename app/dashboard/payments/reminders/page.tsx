"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { useAuth } from "@/lib/auth-context"
import { Mail, MessageSquare } from "lucide-react"
import Image from "next/image"

export default function PaymentRemindersPage() {
  const { user, loading } = useAuth()
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([])
  const [reminderType, setReminderType] = useState<"email" | "sms">("email")
  const [invoices, setInvoices] = useState<any[]>([])
  const [dataLoading, setDataLoading] = useState(true)

  useEffect(() => {
    fetchInvoices()
  }, [])

  const fetchInvoices = async () => {
    try {
      const res = await fetch("/api/invoices")
      if (res.ok) {
        const data = await res.json()
        setInvoices(data.invoices || [])
      }
    } catch (error) {
      console.error("Error fetching invoices:", error)
      setInvoices([])
    } finally {
      setDataLoading(false)
    }
  }

  if (loading || dataLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">Loading...</div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">Please log in to view payment reminders</div>
      </div>
    )
  }

  const overdueInvoices = invoices
    .filter((inv: any) => inv.status === "overdue" || inv.status === "sent" || inv.status === "partially_paid")
    .filter(
      (inv: any) =>
        inv.invoiceNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inv.clientName?.toLowerCase().includes(searchTerm.toLowerCase()),
    )

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedInvoices(overdueInvoices.map((inv) => inv.id))
    } else {
      setSelectedInvoices([])
    }
  }

  const handleSelectInvoice = (invoiceId: string, checked: boolean) => {
    if (checked) {
      setSelectedInvoices([...selectedInvoices, invoiceId])
    } else {
      setSelectedInvoices(selectedInvoices.filter((id) => id !== invoiceId))
    }
  }

  const handleSendReminders = () => {
    if (selectedInvoices.length === 0) {
      alert("Please select at least one invoice")
      return
    }

    alert(`Sending ${reminderType} reminders to ${selectedInvoices.length} client(s)...`)
    setSelectedInvoices([])
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Image src="/logo.png" alt="QCC Logo" width={120} height={40} className="object-contain" />
        </div>
        <div className="flex gap-2">
          <Select value={reminderType} onValueChange={(value: "email" | "sms") => setReminderType(value)}>
            <SelectTrigger className="w-40">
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
          <Button
            onClick={handleSendReminders}
            disabled={selectedInvoices.length === 0}
            className="bg-teal-600 hover:bg-teal-700"
          >
            Send Reminders ({selectedInvoices.length})
          </Button>
        </div>
      </div>

      <div>
        <h1 className="text-2xl font-semibold text-gray-700">Send Payment Reminders</h1>
        <p className="text-sm text-gray-500 mt-1">Select invoices to send payment reminders</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Overdue & Pending Invoices</CardTitle>
            <Input
              placeholder="Search invoices..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-64"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="px-4 py-3 text-left">
                    <Checkbox
                      checked={selectedInvoices.length === overdueInvoices.length && overdueInvoices.length > 0}
                      onCheckedChange={handleSelectAll}
                    />
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">INVOICE NO.</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">CLIENT</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">AMOUNT</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">DUE DATE</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">STATUS</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">DAYS OVERDUE</th>
                </tr>
              </thead>
              <tbody>
                {overdueInvoices.map((invoice, index) => {
                  const daysOverdue = Math.floor(
                    (new Date().getTime() - new Date(invoice.dueDate).getTime()) / (1000 * 60 * 60 * 24),
                  )

                  return (
                    <tr key={invoice.id} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                      <td className="px-4 py-3">
                        <Checkbox
                          checked={selectedInvoices.includes(invoice.id)}
                          onCheckedChange={(checked) => handleSelectInvoice(invoice.id, checked as boolean)}
                        />
                      </td>
                      <td className="px-4 py-3 text-sm text-blue-600 font-medium">{invoice.invoiceNumber}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">{invoice.clientName}</td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-700">
                        GH₵ {invoice.totalAmount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{invoice.dueDate}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-medium px-2 py-1 rounded ${
                            invoice.status === "overdue"
                              ? "bg-red-50 text-red-600"
                              : invoice.status === "partially_paid"
                                ? "bg-amber-50 text-amber-600"
                                : "bg-blue-50 text-blue-600"
                          }`}
                        >
                          {invoice.status.toUpperCase().replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {daysOverdue > 0 ? (
                          <span className="text-red-600 font-medium">{daysOverdue} days</span>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {overdueInvoices.length === 0 && (
            <div className="text-center py-12 text-gray-500">No overdue or pending invoices found</div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
