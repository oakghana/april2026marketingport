"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { 
  ArrowLeft, 
  Download, 
  Printer, 
  FileText, 
  MapPin, 
  Calendar, 
  User, 
  Mail,
  Phone,
  Home,
  Award,
  CheckCircle2,
  Clock,
  Loader2
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface ServiceCertificate {
  id: string
  certificate_number: string
  estimate_id: string
  client_name: string
  client_contact: string | null
  client_email: string | null
  client_location: string | null
  house_number: string | null
  service_against: string[]
  chemical_treatments: any[]
  services_effective_from: string
  services_effective_to: string
  license_number: string
  status: string
  prepared_by: string
  approved_by: string | null
  notes: string | null
  created_at: string
  updated_at: string
  metadata?: {
    estimate_number?: string
    jcr_number?: string
    source?: string
  }
  estimate?: {
    id: string
    estimate_number: string
    jcr_number: string
    total_amount: number
  }
  prepared_by_profile?: {
    id: string
    full_name: string
    email: string
  }
  approved_by_profile?: {
    id: string
    full_name: string
    email: string
  }
}

export default function ViewServiceCertificatePage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [certificate, setCertificate] = useState<ServiceCertificate | null>(null)
  const [loading, setLoading] = useState(true)
  const [printing, setPrinting] = useState(false)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    fetchCertificate()
  }, [params.id])

  const fetchCertificate = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/service-certificates?estimateId=${params.id}`)
      
      if (!response.ok) {
        throw new Error("Failed to fetch certificate")
      }
      
      const result = await response.json()
      
      if (result.success && result.data && result.data.length > 0) {
        setCertificate(result.data[0])
      } else {
        setCertificate(null)
      }
    } catch (error: any) {
      console.error("Error fetching certificate:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load certificate"
      })
    } finally {
      setLoading(false)
    }
  }

  const handlePrint = () => {
    if (!certificate?.id) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Certificate ID is missing"
      })
      return
    }

    setPrinting(true)
    // Open PDF in new window for printing
    const printWindow = window.open(
      `/api/service-certificates/${certificate.id}/pdf`,
      '_blank',
      'width=1200,height=800'
    )
    
    if (printWindow) {
      toast({
        title: "Opening Print Preview",
        description: "Certificate is being prepared for printing"
      })
    } else {
      toast({
        variant: "destructive",
        title: "Popup Blocked",
        description: "Please allow popups to print the certificate"
      })
    }
    
    setPrinting(false)
  }

  const handleDownload = async () => {
    if (!certificate?.id) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Certificate ID is missing"
      })
      return
    }

    setDownloading(true)
    try {
      const response = await fetch(`/api/service-certificates/${certificate.id}/pdf`)
      
      if (!response.ok) {
        throw new Error("Failed to generate PDF")
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${certificate.certificate_number || 'certificate'}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      
      toast({
        title: "Download Complete",
        description: `Certificate ${certificate.certificate_number} downloaded successfully`
      })
    } catch (error: any) {
      console.error("Download error:", error)
      toast({
        variant: "destructive",
        title: "Download Failed",
        description: error.message || "Failed to download certificate"
      })
    } finally {
      setDownloading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const configs: Record<string, { variant: any; label: string; icon: any }> = {
      draft: { variant: "secondary", label: "Draft", icon: Clock },
      prepared: { variant: "default", label: "Prepared", icon: FileText },
      approved: { variant: "default", label: "Approved", icon: CheckCircle2 },
      issued: { variant: "default", label: "Issued", icon: Award },
    }
    
    const config = configs[status] || configs.draft
    const Icon = config.icon
    
    return (
      <Badge variant={config.variant} className="flex items-center gap-1 w-fit">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    )
  }

  if (loading) {
    return (
      <div className="container py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Loading certificate...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!certificate) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="py-12">
            <div className="text-center space-y-4">
              <FileText className="h-16 w-16 text-muted-foreground mx-auto" />
              <div>
                <h3 className="text-xl font-semibold mb-2">Certificate Not Found</h3>
                <p className="text-muted-foreground">
                  The certificate you're looking for doesn't exist or hasn't been generated yet.
                </p>
              </div>
              <Button onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Go Back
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
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">{certificate.certificate_number}</h1>
            <p className="text-sm text-muted-foreground">
              Service Certificate Details
            </p>
          </div>
        </div>
        
        <div className="flex gap-2 flex-wrap">
          <Button 
            variant="outline" 
            onClick={handlePrint}
            disabled={printing}
          >
            <Printer className="mr-2 h-4 w-4" />
            {printing ? "Opening..." : "Print"}
          </Button>
          <Button 
            onClick={handleDownload}
            disabled={downloading}
          >
            {downloading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Downloading...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Download PDF
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Status */}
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
              <p className="text-base font-semibold">{certificate.client_name}</p>
            </div>
            
            {certificate.client_email && (
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Mail className="h-4 w-4" />
                  Email
                </p>
                <p className="text-sm">{certificate.client_email}</p>
              </div>
            )}
            
            {certificate.client_contact && (
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Phone className="h-4 w-4" />
                  Contact
                </p>
                <p className="text-sm">{certificate.client_contact}</p>
              </div>
            )}
            
            {certificate.client_location && (
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  Location
                </p>
                <p className="text-sm">{certificate.client_location}</p>
              </div>
            )}
            
            {certificate.house_number && (
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Home className="h-4 w-4" />
                  House Number
                </p>
                <p className="text-sm">{certificate.house_number}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Certificate Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5" />
              Certificate Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Certificate Number</p>
              <p className="text-base font-semibold">{certificate.certificate_number}</p>
            </div>
            
            {certificate.metadata?.jcr_number && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">JCR Number</p>
                <p className="text-base font-semibold">{certificate.metadata.jcr_number}</p>
              </div>
            )}
            
            {certificate.metadata?.estimate_number && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Estimate Number</p>
                <p className="text-sm">{certificate.metadata.estimate_number}</p>
              </div>
            )}
            
            <div>
              <p className="text-sm font-medium text-muted-foreground">License Number</p>
              <p className="text-sm">{certificate.license_number}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Effective From
                </p>
                <p className="text-sm">
                  {format(new Date(certificate.services_effective_from), 'MMM dd, yyyy')}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Effective To
                </p>
                <p className="text-sm">
                  {format(new Date(certificate.services_effective_to), 'MMM dd, yyyy')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Services */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Services Against</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {certificate.service_against && certificate.service_against.length > 0 ? (
                certificate.service_against.map((service, index) => (
                  <Badge key={index} variant="secondary">
                    {service}
                  </Badge>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No services specified</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Chemical Treatments */}
        {certificate.chemical_treatments && certificate.chemical_treatments.length > 0 && (
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Chemical Treatments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {certificate.chemical_treatments.map((treatment, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium">{treatment.name}</p>
                      {treatment.against && (
                        <p className="text-sm text-muted-foreground">Against: {treatment.against}</p>
                      )}
                    </div>
                    <div className="text-right text-sm">
                      <p>{treatment.quantity} {treatment.unit}</p>
                      {treatment.rate && (
                        <p className="text-muted-foreground">@ GHS {treatment.rate}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Notes */}
        {certificate.notes && (
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{certificate.notes}</p>
            </CardContent>
          </Card>
        )}

        {/* Metadata */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Additional Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {certificate.prepared_by_profile && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Prepared By</p>
                  <p className="text-sm">{certificate.prepared_by_profile.full_name}</p>
                </div>
              )}
              
              {certificate.approved_by_profile && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Approved By</p>
                  <p className="text-sm">{certificate.approved_by_profile.full_name}</p>
                </div>
              )}
              
              <div>
                <p className="text-sm font-medium text-muted-foreground">Created Date</p>
                <p className="text-sm">
                  {format(new Date(certificate.created_at), 'MMM dd, yyyy HH:mm')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
