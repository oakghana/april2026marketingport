import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FileText, Clock, CheckCircle, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export function StaffDashboard() {
  const myRequests = [
    {
      id: 1,
      title: "Pest Control - My Office",
      type: "Pest Control",
      status: "Approved",
      date: "2025-01-15",
      amount: "GHS 1,200",
    },
    {
      id: 2,
      title: "Client Meeting - Accra",
      type: "Meeting",
      status: "Pending HOD",
      date: "2025-01-16",
      amount: "GHS 800",
    },
    {
      id: 3,
      title: "Business Cards",
      type: "Business Cards",
      status: "In Progress",
      date: "2025-01-14",
      amount: "GHS 500",
    },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Staff Dashboard</h1>
        <p className="text-muted-foreground mt-1">Submit and track your requests</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Requests</CardTitle>
            <FileText className="h-5 w-5 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">12</div>
            <p className="text-xs text-muted-foreground mt-1">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending</CardTitle>
            <Clock className="h-5 w-5 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">3</div>
            <p className="text-xs text-muted-foreground mt-1">Awaiting approval</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Approved</CardTitle>
            <CheckCircle className="h-5 w-5 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">8</div>
            <p className="text-xs text-muted-foreground mt-1">Successfully approved</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Rejected</CardTitle>
            <XCircle className="h-5 w-5 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">1</div>
            <p className="text-xs text-muted-foreground mt-1">Needs revision</p>
          </CardContent>
        </Card>
      </div>

      {/* My Requests */}
      <Card>
        <CardHeader>
          <CardTitle>My Requests</CardTitle>
          <CardDescription>Track your submitted requests</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {myRequests.map((request) => (
              <div key={request.id} className="flex items-center justify-between border rounded-lg p-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="font-medium text-foreground">{request.title}</h3>
                    <Badge variant="outline">{request.type}</Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>{request.date}</span>
                    <span>•</span>
                    <span className="font-medium text-foreground">{request.amount}</span>
                  </div>
                  <Badge
                    variant={
                      request.status === "Approved"
                        ? "default"
                        : request.status.includes("Pending")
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
            View All My Requests
          </Button>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-l-4 border-l-primary">
          <CardHeader>
            <CardTitle className="text-base">Pest Control Request</CardTitle>
            <CardDescription>Request pest control services</CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full">Create Request</Button>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-success">
          <CardHeader>
            <CardTitle className="text-base">Meeting Request</CardTitle>
            <CardDescription>Schedule a client meeting</CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full">Create Request</Button>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-info">
          <CardHeader>
            <CardTitle className="text-base">Business Cards</CardTitle>
            <CardDescription>Order business cards</CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full">Create Request</Button>
          </CardContent>
        </Card>
      </div>

      {/* Guidelines */}
      <Card>
        <CardHeader>
          <CardTitle>Request Guidelines</CardTitle>
          <CardDescription>Important information for submitting requests</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <CheckCircle className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
              <span>All requests require HOD approval before proceeding to Director</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
              <span>Provide detailed information to speed up the approval process</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
              <span>You will receive email notifications for status updates</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
              <span>Urgent requests should be marked as high priority</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
