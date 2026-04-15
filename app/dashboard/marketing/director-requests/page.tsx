"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CheckCircle, XCircle, Eye, Users } from "lucide-react"

export default function DirectorRequestsPage() {
  const directorRequests = [
    {
      id: "DIR-001",
      title: "National Pest Control Campaign",
      requestedBy: "Managing Director",
      priority: "High",
      description: "Launch nationwide campaign for new eco-friendly pest control services",
      date: "2024-01-16",
      status: "Pending",
    },
    {
      id: "DIR-002",
      title: "Regional Training Program",
      requestedBy: "HOD Operations",
      priority: "Medium",
      description: "Organize training for all regional marketing teams on new CRM system",
      date: "2024-01-15",
      status: "Pending",
    },
  ]

  const handleApprove = (id: string) => {
    console.log("[v0] Approving director request:", id)
    // Approval logic here
  }

  const handleReject = (id: string) => {
    console.log("[v0] Rejecting director request:", id)
    // Rejection logic here
  }

  const handleAssign = (id: string) => {
    console.log("[v0] Assigning director request:", id)
    // Assignment logic here
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Director Requests</h1>
        <p className="text-muted-foreground mt-1">Review and assign requests from Director and HOD</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pending Director/HOD Requests</CardTitle>
          <CardDescription>High-level requests requiring approval and team assignment</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Request ID</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Requested By</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {directorRequests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="font-medium">{request.id}</TableCell>
                  <TableCell className="font-medium">{request.title}</TableCell>
                  <TableCell>{request.requestedBy}</TableCell>
                  <TableCell>
                    <Badge variant={request.priority === "High" ? "destructive" : "secondary"}>
                      {request.priority}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-xs truncate">{request.description}</TableCell>
                  <TableCell>{new Date(request.date).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleAssign(request.id)}>
                        <Users className="mr-1 h-3 w-3" />
                        Assign Team
                      </Button>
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
