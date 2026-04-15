import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FileText, CheckSquare, Users, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export function HODDashboard() {
  const teamRequests = [
    {
      id: 1,
      title: "Pest Control - Office Block A",
      requestedBy: "Mary Adjei",
      status: "Pending Your Approval",
      date: "2025-01-15",
      amount: "GHS 1,500",
    },
    {
      id: 2,
      title: "Meeting with Client XYZ",
      requestedBy: "Peter Boateng",
      status: "Pending Your Approval",
      date: "2025-01-16",
      amount: "GHS 900",
    },
    {
      id: 3,
      title: "Business Cards - Team",
      requestedBy: "Grace Mensah",
      status: "Approved by You",
      date: "2025-01-14",
      amount: "GHS 600",
    },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Head of Department Dashboard</h1>
        <p className="text-muted-foreground mt-1">Manage your team's requests and approvals</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Team Requests</CardTitle>
            <FileText className="h-5 w-5 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">28</div>
            <p className="text-xs text-muted-foreground mt-1">This month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Approval</CardTitle>
            <CheckSquare className="h-5 w-5 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">7</div>
            <p className="text-xs text-muted-foreground mt-1">Awaiting your review</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Team Members</CardTitle>
            <Users className="h-5 w-5 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">12</div>
            <p className="text-xs text-muted-foreground mt-1">Active staff</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg. Response Time</CardTitle>
            <Clock className="h-5 w-5 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">4.2h</div>
            <p className="text-xs text-muted-foreground mt-1">
              <span className="text-success">-1.2h</span> improvement
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Team Requests */}
      <Card>
        <CardHeader>
          <CardTitle>Team Requests</CardTitle>
          <CardDescription>Recent requests from your department</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {teamRequests.map((request) => (
              <div key={request.id} className="flex items-center justify-between border rounded-lg p-4">
                <div className="space-y-2 flex-1">
                  <h3 className="font-medium text-foreground">{request.title}</h3>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>By: {request.requestedBy}</span>
                    <span>•</span>
                    <span>{request.date}</span>
                    <span>•</span>
                    <span className="font-medium text-foreground">{request.amount}</span>
                  </div>
                  <Badge variant={request.status.includes("Pending") ? "secondary" : "default"}>{request.status}</Badge>
                </div>
                {request.status.includes("Pending") && (
                  <div className="flex gap-2 ml-4">
                    <Button size="sm" variant="outline">
                      Reject
                    </Button>
                    <Button size="sm">Approve</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <Button variant="outline" className="w-full mt-4 bg-transparent">
            View All Team Requests
          </Button>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button variant="outline" className="w-full justify-start bg-transparent">
              <FileText className="mr-2 h-4 w-4" />
              Create Request for Team
            </Button>
            <Button variant="outline" className="w-full justify-start bg-transparent">
              <CheckSquare className="mr-2 h-4 w-4" />
              Review Pending Approvals
            </Button>
            <Button variant="outline" className="w-full justify-start bg-transparent">
              <Users className="mr-2 h-4 w-4" />
              View Team Activity
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Department Budget</CardTitle>
            <CardDescription>Monthly allocation and usage</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Used</span>
                  <span className="text-sm font-medium text-foreground">GHS 18,500 / GHS 25,000</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: "74%" }} />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">74% of monthly budget used</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
