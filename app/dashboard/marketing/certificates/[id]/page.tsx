"use client"

import { useEffect, useState, useMemo, useCallback, lazy, Suspense } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Download, Edit, FileText, MapPin, Calendar, User, Briefcase } from "lucide-react"
import { toast } from "sonner"

// Lazy load PDF generator for better performance
const PDFGenerator = lazy(() => import("@/lib/pdf/certificate-generator").then(module => ({
  default: () => null // PDF generation is called programmatically, not rendered
})))

interface Certificate {
  id: string
  certificate_number: string
  issue_date: string
  expiry_date: string
  client_name: string
  location: string | null
  gps_coordinates: string | null
  house_number: string | null
  services_description: string | null
  job_types: string[] | null
  managing_director_signature_url: string | null
  status: string
  pdf_url: string | null
  created_at: string
  estimate?: {
    estimate_number: string
    total_amount: number
  }
}

export default function ViewCertificatePage() {
  const params = useParams()
  const router = useRouter()
  const [certificate, setCertificate] = useState<Certificate | null>(null)
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    fetchCertificate()
  }, [params.id])

  const fetchCertificate = async () => {
    try {
      const response = await fetch(`/api/marketing/certificates/${params.id}`)
      if (!response.ok) throw new Error("Failed to fetch certificate")
      
      const data = await response.json()
      setCertificate(data)
    } catch (error) {
      console.error("Error fetching certificate:", error)
      toast.error("Failed to load certificate")
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async () => {
    if (!certificate?.pdf_url) {
      toast.error("PDF not available")
      return
    }

    setDownloading(true)
    try {
      const response = await fetch(certificate.pdf_url)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${certificate.certificate_number}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      toast.success("Certificate downloaded successfully")
    } catch (error) {
      console.error("Download error:", error)
      toast.error("Failed to download certificate")
    } finally {
      setDownloading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      draft: { variant: "secondary", label: "Draft" },
      generated: { variant: "default", label: "Generated" },
      issued: { variant: "success", label: "Issued" },
      expired: { variant: "destructive", label: "Expired" },
      revoked: { variant: "destructive", label: "Revoked" }
    }
    const config = variants[status] || variants.draft
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  if (loading) {
    return (
      <div className="container py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading certificate...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!certificate) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="py-8">
            <div className="text-center">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Certificate Not Found</h3>
              <p className="text-muted-foreground mb-4">
                The certificate you're looking for doesn't exist.
              </p>
              <Button asChild>
                <Link href="/dashboard/marketing/certificates">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Certificates
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" asChild>
            <Link href="/dashboard/marketing/certificates">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{certificate.certificate_number}</h1>
            <p className="text-muted-foreground">Certificate Details</p>
          </div>
        </div>
        <div className="flex gap-2">
          {certificate.status === "draft" && (
            <Button variant="outline" asChild>
              <Link href={`/dashboard/marketing/certificates/${certificate.id}/edit`}>
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </Link>
            </Button>
          )}
          {certificate.pdf_url && (
            <Button onClick={handleDownload} disabled={downloading}>
              <Download className="mr-2 h-4 w-4" />
              {downloading ? "Downloading..." : "Download PDF"}
            </Button>
          )}
        </div>
      </div>

      {/* Status Badge */}
      <div>
        {getStatusBadge(certificate.status)}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Client Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Client Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Client Name</p>
              <p className="text-lg font-semibold">{certificate.client_name}</p>
            </div>
            {certificate.location && (
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  Location
                </p>
                <p className="text-sm">{certificate.location}</p>
              </div>
            )}
            {certificate.house_number && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">House Number</p>
                <p className="text-sm">{certificate.house_number}</p>
              </div>
            )}
            {certificate.gps_coordinates && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">GPS Coordinates</p>
                <p className="text-sm font-mono">{certificate.gps_coordinates}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Certificate Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Certificate Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Certificate Number</p>
              <p className="text-lg font-mono">{certificate.certificate_number}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Issue Date</p>
                <p className="text-sm">{format(new Date(certificate.issue_date), "dd MMM yyyy")}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Expiry Date</p>
                <p className="text-sm">{format(new Date(certificate.expiry_date), "dd MMM yyyy")}</p>
              </div>
            </div>
            {certificate.estimate && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Related Estimate</p>
                <p className="text-sm">{certificate.estimate.estimate_number}</p>
                <p className="text-xs text-muted-foreground">
                  Amount: GH₵ {certificate.estimate.total_amount?.toLocaleString()}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Services Information */}
        {certificate.services_description && (
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="h-5 w-5" />
                Services Provided
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{certificate.services_description}</p>
              {certificate.job_types && certificate.job_types.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-medium text-muted-foreground mb-2">Treatment Types:</p>
                  <div className="flex flex-wrap gap-2">
                    {certificate.job_types.map((type, index) => (
                      <Badge key={index} variant="outline">
                        {type}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Authorization */}
        {certificate.managing_director_signature_url && (
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Authorization</CardTitle>
              <CardDescription>Managing Director's Signature</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg p-4 bg-muted/50 inline-block">
                <img 
                  src={certificate.managing_director_signature_url} 
                  alt="MD Signature" 
                  className="h-24 w-auto"
                />
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Metadata */}
      <Card>
        <CardHeader>
          <CardTitle>Certificate Metadata</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Status</p>
              <p className="font-medium">{certificate.status}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Created</p>
              <p className="font-medium">{format(new Date(certificate.created_at), "dd MMM yyyy")}</p>
            </div>
            {certificate.pdf_url && (
              <div>
                <p className="text-muted-foreground">PDF</p>
                <p className="font-medium text-green-600">Available</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
