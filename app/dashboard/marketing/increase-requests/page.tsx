"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CheckCircle, XCircle, Eye, Percent } from "lucide-react"

export default function IncreaseRequestsPage() {
  const increaseRequests = [
    {
      id: "INC-001",
      location: "Kumasi Branch",
      requestedBy: "Regional Manager",
      type: "Discount Increase",
      currentRate: "5%",
      requestedRate: "8%",
      reason: "High volume client - 50+ services per month",
      date: "2024-01-15",
      status: "Pending",
    },
    {
      id: "INC-002",
      location: "Takoradi Branch",
      requestedBy: "Branch Manager",
      type: "Commission Increase",
      currentRate: "10%",
      requestedRate: "12%",
      reason: "Exceeded quarterly targets by 150%",
      date: "2024-01-14",
      status: "Pending",
    },
  ]

  const handleApprove = (id: string) => {
    console.log("[v0] Approving increase request:", id)
    // Approval logic here
  }

  const handleReject = (id: string) => {
    console.log("[v0] Rejecting increase request:", id)
    // Rejection logic here
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">% Increase Requests</h1>
        <p className="text-muted-foreground mt-1">Review discount and commission rate increase requests</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pending Increase Requests</CardTitle>
          <CardDescription>Requests for discount or commission rate increases from regional offices</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Request ID</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Current Rate</TableHead>
                <TableHead>Requested Rate</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {increaseRequests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="font-medium">{request.id}</TableCell>
                  <TableCell>{request.location}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      <Percent className="mr-1 h-3 w-3" />
                      {request.type}
                    </Badge>
                  </TableCell>
                  <TableCell>{request.currentRate}</TableCell>
                  <TableCell className="font-semibold text-primary">{request.requestedRate}</TableCell>
                  <TableCell className="max-w-xs truncate">{request.reason}</TableCell>
                  <TableCell>{new Date(request.date).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button size="sm" variant="outline">
                        <Eye className="mr-1 h-3 w-3" />
                        View
                      </Button>
                      <Button size="sm" onClick={() => handleApprove(request.id)}>
                        <CheckCircle className="mr-1 h-3 w-3" />
                        Approve
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => handleReject(request.id)}>
                        <XCircle className="mr-1 h-3 w-3" />
                        Reject
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
