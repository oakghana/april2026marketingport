import { Card, CardContent } from "@/components/ui/card"
import { FileText } from "lucide-react"
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { Receipt } from "lucide-react"
import { useEffect, useState } from "react"

interface UserProfile {
  id: string
  role_name: string
  location_name?: string | null
  [key: string]: any
}

interface AccountsDashboardProps {
  user: UserProfile
}

export function AccountsDashboard({ user }: AccountsDashboardProps) {
  const [estimates, setEstimates] = useState([])
  const [invoices, setInvoices] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  const userLocation = user?.location_name || "Head Office"
  const isHeadOffice = userLocation === "Head Office" || user?.role_name === "admin" || user?.role_name === "accounts"

  useEffect(() => {
    fetchAccountsData()
  }, [])

  const fetchAccountsData = async () => {
    try {
      const [estimatesRes, invoicesRes, paymentsRes] = await Promise.all([
        fetch("/api/pest-control-estimates"),
        fetch("/api/invoices"),
        fetch("/api/payments"),
      ])

      if (estimatesRes.ok) {
        const data = await estimatesRes.json()
        setEstimates(data.estimates || [])
      }

      if (invoicesRes.ok) {
        const data = await invoicesRes.json()
        setInvoices(data.invoices || [])
      }

      if (paymentsRes.ok) {
        const data = await paymentsRes.json()
        setPayments(data.payments || [])
      }
    } catch (error) {
      console.error("Error fetching accounts data:", error)
    } finally {
      setLoading(false)
    }
  }

  const filteredInvoices = isHeadOffice
    ? invoices
    : invoices.filter((inv: any) => {
        const estimate = estimates.find((est: any) => est.id === inv.requestId)
        return (estimate as any)?.location === userLocation
      })

  const filteredPayments = isHeadOffice
    ? payments
    : payments.filter((pay: any) => {
        const invoice = invoices.find((inv: any) => inv.invoiceNumber === pay.invoiceNumber)
        const estimate = estimates.find((est: any) => est.id === (invoice as any)?.requestId)
        return (estimate as any)?.location === userLocation
      })

  const totalServices = estimates.length
  const totalInvoices = filteredInvoices.length

  // Calculate sales data from real invoices
  const salesData = invoices.slice(0, 6).map((inv: any, idx) => ({
    month: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"][idx] || `Month ${idx + 1}`,
    amount: inv.totalAmount || 0,
  }))

  // Calculate trend data from real estimates
  const trendData = estimates.slice(0, 6).map((est: any, idx) => ({
    month: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"][idx] || `Month ${idx + 1}`,
    value: idx * 5 + 35, // Placeholder calculation
  }))

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Accounts Dashboard</h1>
        <p className="text-muted-foreground mt-1">Financial management and invoicing</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="bg-yellow-50 border-yellow-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-4xl font-bold text-gray-800">{totalServices.toLocaleString()}</div>
                <p className="text-sm text-gray-600 mt-2">NUMBER PEST SERVICES RECORDED</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-yellow-200 flex items-center justify-center">
                <FileText className="h-6 w-6 text-yellow-700" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-cyan-50 border-cyan-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-4xl font-bold text-gray-800">{totalInvoices.toLocaleString()}</div>
                <p className="text-sm text-gray-600 mt-2">TOTAL NUMBER OF INVOICE/PAYMENT MADE ON SERVICES</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-cyan-200 flex items-center justify-center">
                <Receipt className="h-6 w-6 text-cyan-700" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="bg-gray-200 py-4 text-center">
            <h2 className="text-xl font-semibold text-gray-700">MARKETING SALES TRACKING SYSTEM</h2>
          </div>

          <div className="bg-gradient-to-r from-teal-600 to-cyan-500 h-16" />

          <div className="p-8 bg-white">
            <div className="grid grid-cols-2 gap-8">
              {/* Bar Chart */}
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salesData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="month" stroke="#6b7280" />
                    <YAxis stroke="#6b7280" />
                    <Tooltip />
                    <Bar dataKey="amount" fill="#0d9488" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Line Chart */}
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="month" stroke="#6b7280" />
                    <YAxis stroke="#6b7280" />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#0d9488"
                      strokeWidth={3}
                      dot={{ fill: "#0d9488", r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="bg-gray-100 py-3 text-center border-t">
            <p className="text-sm text-gray-600">POWERED BY THE ISD</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
