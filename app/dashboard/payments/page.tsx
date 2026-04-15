"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Loader2 } from "lucide-react"
import Link from "next/link"
import { SortableTable, type Column } from "@/components/ui/sortable-table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { generatePDF } from "@/lib/pdf-generator"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"

export default function PaymentsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const [payments, setPayments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchPayments() {
      try {
        const response = await fetch("/api/payments")
        const result = await response.json()

        if (!result.success) {
          throw new Error(result.error || "Failed to fetch payments")
        }

        const mappedPayments = (result.payments || []).map((payment: any) => ({
          id: payment.id,
          jcrNumber: payment.payment_number || "N/A",
          invoiceNumber: payment.invoice?.invoice_number || "N/A",
          invoiceId: payment.invoice_id,
          clientName: payment.invoice?.client?.name || "N/A",
          location: "N/A", // Not in schema
          amount: payment.amount || 0,
          discount: "0%", // Not in schema
          commission: "0%", // Not in schema
          date: payment.payment_date || payment.created_at?.split("T")[0] || "N/A",
          method: payment.payment_method || "N/A",
          reference: payment.payment_number || "N/A",
          status: payment.status || "pending",
        }))

        setPayments(mappedPayments)
      } catch (error: any) {
        console.error("[v0] Error fetching payments:", error.message)
        toast({
          title: "Error",
          description: error.message || "Failed to load payments. Please try again.",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }
    fetchPayments()
  }, [toast])

  const filteredPayments = payments

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      completed: "default",
      pending: "secondary",
      processing: "outline",
    }
    return <Badge variant={variants[status] || "outline"}>{status.toUpperCase()}</Badge>
  }

  const handleAction = async (action: string, item: any) => {
    switch (action) {
      case "view":
        router.push(`/dashboard/payments/${item.id}`)
        break
      case "pdf":
        try {
          const response = await fetch(`/api/payments/${item.id}/pdf`, {
            method: "POST",
          })

          if (!response.ok) {
            throw new Error("Failed to generate PDF")
          }

          const blob = await response.blob()
          const url = window.URL.createObjectURL(blob)
          const a = document.createElement("a")
          a.href = url
          a.download = `payment-${item.reference}.pdf`
          document.body.appendChild(a)
          a.click()
          document.body.removeChild(a)
          window.URL.revokeObjectURL(url)

          toast({
            title: "Success",
            description: "Payment PDF generated successfully",
          })
        } catch (error) {
          console.error("Error generating PDF:", error)
          toast({
            title: "Error",
            description: "Failed to generate PDF",
            variant: "destructive",
          })
        }
        break
      case "email":
        try {
          // TODO: Implement email API
          toast({
            title: "Feature Coming Soon",
            description: "Email functionality will be available soon",
          })
        } catch (error) {
          console.error("Error sending email:", error)
          toast({
            title: "Error",
            description: "Failed to send email",
            variant: "destructive",
          })
        }
        break
      case "invoice":
        if (item.invoiceId) {
          router.push(`/dashboard/invoices/${item.invoiceId}`)
        } else {
          toast({
            title: "Invoice Not Found",
            description: "No invoice linked to this payment",
            variant: "destructive",
          })
        }
        break
    }
  }

  const columns: Column<any>[] = [
    { key: "jcrNumber", label: "JCR No.", sortable: true },
    { key: "invoiceNumber", label: "Invoice No.", sortable: true },
    { key: "clientName", label: "Client", sortable: true },
    { key: "location", label: "Location", sortable: true },
    {
      key: "amount",
      label: "Amount",
      sortable: true,
      render: (item) => `GHS ${item.amount.toLocaleString()}`,
    },
    { key: "discount", label: "Discount", sortable: true },
    { key: "commission", label: "Commission", sortable: true },
    { key: "date", label: "Payment Date", sortable: true },
    { key: "method", label: "Method", sortable: true },
    { key: "reference", label: "Reference", sortable: true },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (item) => getStatusBadge(item.status),
    },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
      render: (item) => (
        <Select onValueChange={(value) => handleAction(value, item)}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Select Action" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="view">View Details</SelectItem>
            <SelectItem value="pdf">Download PDF</SelectItem>
            <SelectItem value="email">Email to Client</SelectItem>
            <SelectItem value="invoice">View Invoice</SelectItem>
          </SelectContent>
        </Select>
      ),
    },
  ]

  const canRecordPayment = ["admin", "accounts", "regional-accounts"].includes(user?.role_name || "")

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading payments...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">All Payments</h1>
          <p className="text-muted-foreground mt-1">Manage all payment records and transactions</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/payments/summary">
            <Button variant="outline">Payment Summary</Button>
          </Link>
          {canRecordPayment && (
            <Link href="/dashboard/payments/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Record Payment
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Sortable Table */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Records</CardTitle>
          <CardDescription>View and manage all payment transactions</CardDescription>
        </CardHeader>
        <CardContent>
          <SortableTable
            data={filteredPayments}
            columns={columns}
            searchKeys={["invoiceNumber", "clientName", "jcrNumber", "reference"]}
            searchPlaceholder="Search payments..."
            emptyMessage="No payments found"
          />
        </CardContent>
      </Card>
    </div>
  )
}
