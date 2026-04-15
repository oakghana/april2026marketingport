"use client"

import { useParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Printer, Download } from "lucide-react"
import Link from "next/link"
import { mockRequests } from "@/lib/mock-data"
import { buildBusinessCardPDFData, generatePestControlPDF, generateBusinessCardPDF, openPDFInNewWindow } from "@/lib/pdf-templates"
import { useToast } from "@/hooks/use-toast"

export default function RequestDetailPage() {
  const params = useParams()
  const { toast } = useToast()

  console.log("[v0] RequestDetailPage rendering for id:", params.id)

  if (params.id === "new") {
    console.log('[v0] RequestDetailPage: Detected "new" as id, this should not happen!')
    return null
  }

  const request = mockRequests.find((r) => r.id === params.id)

  if (!request) {
    console.log("[v0] RequestDetailPage: Request not found for id:", params.id)
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/my-requests">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <h1 className="text-3xl font-bold">Request Not Found</h1>
        </div>
      </div>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "approved":
        return "default"
      case "pending":
        return "secondary"
      case "rejected":
        return "destructive"
      default:
        return "outline"
    }
  }

  const handlePrint = () => {
    if (request.type === "pest-control") {
      const pdfData = {
        id: request.id,
        fullName: request.requestedBy,
        designation: "Staff Member",
        department: "General Services",
        facilitiesToBeTreated: request.title,
        location: request.location || "N/A",
        services: {
          insectControl: true,
          rodentControl: false,
          reptileControl: false,
        },
        dateRequired: request.date,
        telephone: "",
        applicantSignatureDate: request.date,
        isStaff: true,
      }
      const html = generatePestControlPDF(pdfData)
      openPDFInNewWindow(html)
    } else if (request.type === "business-card") {
      const pdfData = buildBusinessCardPDFData({
        id: request.id,
        request_number: request.id,
        employee_name: request.requestedBy,
        job_title: "",
        department: "",
        quantity: "",
        phone: "",
        email: "",
        card_type: "standard",
        urgency: "standard",
        purpose: request.title,
        design_notes: "",
        amount: 0,
        status: request.status,
        created_at: request.date,
        location: request.location || "",
      })
      const html = generateBusinessCardPDF(pdfData)
      openPDFInNewWindow(html)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/my-requests">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Request Details</h1>
            <p className="text-muted-foreground">Request ID: {request.id}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          <Button variant="outline" onClick={handlePrint}>
            <Download className="mr-2 h-4 w-4" />
            Download
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{request.title}</CardTitle>
              <CardDescription className="capitalize">{request.type.replace("-", " ")} Request</CardDescription>
            </div>
            <Badge variant={getStatusColor(request.status)}>{request.status}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Request ID</p>
              <p className="text-lg">{request.id}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Date Requested</p>
              <p className="text-lg">{new Date(request.date).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Requested By</p>
              <p className="text-lg">{request.requestedBy}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Status</p>
              <Badge variant={getStatusColor(request.status)} className="mt-1">
                {request.status}
              </Badge>
            </div>
            {request.approvedBy && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Approved By</p>
                <p className="text-lg">{request.approvedBy}</p>
              </div>
            )}
            {request.location && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Location</p>
                <p className="text-lg">{request.location}</p>
              </div>
            )}
          </div>

          <div>
            <p className="text-sm font-medium text-muted-foreground mb-2">Description</p>
            <p className="text-base">{request.title}</p>
          </div>

          {request.status.toLowerCase() === "pending" && (
            <div className="flex gap-2 pt-4">
              <Button asChild>
                <Link href={`/dashboard/requests/${request.id}/edit`}>Edit Request</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
