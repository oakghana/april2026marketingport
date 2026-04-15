import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FileText, Clock, CheckCircle, CreditCard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export function ClientDashboard() {
  const assignedRequests = [
    {
      id: 1,
      title: "Pest Control Service - Monthly",
      type: "Pest Control",
      status: "Scheduled",
      date: "2025-01-20",
      assignedTo: "Marketing Team",
    },
    {
      id: 2,
      title: "Quarterly Business Review",
      type: "Meeting",
      status: "Confirmed",
      date: "2025-01-25",
      assignedTo: "Sales Team",
    },
    {
      id: 3,
      title: "Service Delivery - Office Complex",
      type: "Pest Control",
      status: "Completed",
      date: "2025-01-10",
      assignedTo: "Operations",
    },
  ]

  const recentInvoices = [
    { id: "INV-2025-045", amount: "GHS 2,500", status: "Paid", date: "2025-01-15" },
    { id: "INV-2025-032", amount: "GHS 1,800", status: "Pending", date: "2025-01-10" },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Client Dashboard</h1>
        <p className="text-muted-foreground mt-1">View your services and updates</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Services</CardTitle>
            <FileText className="h-5 w-5 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">5</div>
            <p className="text-xs text-muted-foreground mt-1">Currently active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Upcoming</CardTitle>
            <Clock className="h-5 w-5 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">2</div>
            <p className="text-xs text-muted-foreground mt-1">Scheduled services</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
            <CheckCircle className="h-5 w-5 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">28</div>
            <p className="text-xs text-muted-foreground mt-1">This year</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Outstanding</CardTitle>
            <CreditCard className="h-5 w-5 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">GHS 1.8K</div>
            <p className="text-xs text-muted-foreground mt-1">Pending payment</p>
          </CardContent>
        </Card>
      </div>

      {/* Assigned Services */}
      <Card>
        <CardHeader>
          <CardTitle>Your Services</CardTitle>
          <CardDescription>Services assigned to your account</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {assignedRequests.map((request) => (
              <div key={request.id} className="flex items-center justify-between border rounded-lg p-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="font-medium text-foreground">{request.title}</h3>
                    <Badge variant="outline">{request.type}</Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>Assigned to: {request.assignedTo}</span>
                    <span>•</span>
                    <span>{request.date}</span>
                  </div>
                  <Badge
                    variant={
                      request.status === "Completed"
                        ? "default"
                        : request.status === "Confirmed" || request.status === "Scheduled"
                          ? "secondary"
                          : "outline"
                    }
                  >
                    {request.status}
                  </Badge>
                </div>
                <Button size="sm" variant="outline">
                  View Details
                </Button>
              </div>
            ))}
          </div>
          <Button variant="outline" className="w-full mt-4 bg-transparent">
            View All Services
          </Button>
        </CardContent>
      </Card>

      {/* Invoices & Contact */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Invoices</CardTitle>
            <CardDescription>Your billing history</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentInvoices.map((invoice) => (
                <div key={invoice.id} className="flex items-center justify-between border-b pb-3 last:border-0">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">{invoice.id}</p>
                    <p className="text-xs text-muted-foreground">{invoice.date}</p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-sm font-medium text-foreground">{invoice.amount}</p>
                    <Badge variant={invoice.status === "Paid" ? "default" : "secondary"} className="text-xs">
                      {invoice.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="outline" className="w-full mt-4 bg-transparent">
              View All Invoices
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contact Support</CardTitle>
            <CardDescription>Get help with your services</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2 text-sm">
              <p className="text-muted-foreground">Need assistance? Our team is here to help.</p>
              <div className="space-y-1">
                <p className="font-medium text-foreground">Email: support@qcc.com</p>
                <p className="font-medium text-foreground">Phone: +233 XX XXX XXXX</p>
                <p className="font-medium text-foreground">Hours: Mon-Fri, 8AM-5PM</p>
              </div>
            </div>
            <Button className="w-full">Contact Support</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
