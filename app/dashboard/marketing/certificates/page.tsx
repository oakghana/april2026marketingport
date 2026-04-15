"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"
import { 
  FileText, 
  Plus, 
  Search, 
  Download, 
  Eye, 
  Edit, 
  Loader2,
  Calendar,
  MapPin,
  CheckCircle2,
  AlertCircle
} from "lucide-react"
import { format } from "date-fns"

interface Certificate {
  id: string
  certificate_number: string
  estimate_id: string
  services_effective_from: string
  services_effective_to: string
  client_name: string
  client_location?: string
  house_number?: string
  status: "draft" | "generated" | "issued" | "expired" | "revoked"
  created_at: string
  metadata?: {
    pdf_url?: string
  }
  estimate?: {
    estimate_number: string
    total_amount: number
    client_name: string
    jcr_number?: string
  }
}

export default function CertificatesPage() {
  const { user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")

  useEffect(() => {
    fetchCertificates()
  }, [])

  const fetchCertificates = async () => {
    try {
      const response = await fetch("/api/marketing/certificates")
      const data = await response.json()

      if (data.success) {
        setCertificates(data.certificates || [])
      } else {
        throw new Error(data.error || "Failed to load certificates")
      }
    } catch (error: any) {
      console.error("[Certificates] Error:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to load certificates",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      draft: { variant: "secondary", label: "Draft" },
      generated: { variant: "default", label: "Generated" },
      issued: { variant: "default", label: "Issued" },
      expired: { variant: "destructive", label: "Expired" },
      revoked: { variant: "destructive", label: "Revoked" },
    }
    const config = variants[status] || variants.draft
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const filteredCertificates = certificates.filter(
    (cert) =>
      cert.certificate_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cert.client_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cert.estimate?.estimate_number?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading certificates...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Certificates</h1>
          <p className="text-muted-foreground">Generate and manage service certificates from approved estimates</p>
        </div>
        <Link href="/dashboard/marketing/certificates/create">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Create Certificate
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>All Certificates</CardTitle>
              <CardDescription>View and manage certificates issued to clients</CardDescription>
            </div>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search certificates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredCertificates.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-4">
                {searchQuery ? "No certificates match your search" : "No certificates created yet"}
              </p>
              {!searchQuery && (
                <Link href="/dashboard/marketing/certificates/create">
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Certificate
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCertificates.map((cert) => (
                <div
                  key={cert.id}
                  className="rounded-lg border p-4 transition-all hover:border-primary hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold text-lg">{cert.certificate_number}</h3>
                        {getStatusBadge(cert.status)}
                      </div>
                      
                      <div className="space-y-1 text-sm">
                        <p className="font-medium text-foreground">{cert.client_name}</p>
                        {cert.estimate && (
                          <p className="text-muted-foreground">
                            Estimate: {cert.estimate.estimate_number}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-4 text-muted-foreground">
                          {cert.services_effective_from && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              From: {format(new Date(cert.services_effective_from), "MMM dd, yyyy")}
                            </span>
                          )}
                          {cert.services_effective_to && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              To: {format(new Date(cert.services_effective_to), "MMM dd, yyyy")}
                            </span>
                          )}
                          {cert.client_location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {cert.client_location}
                            </span>
                          )}
                          {cert.estimate?.jcr_number && (
                            <span className="flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3 text-green-600" />
                              JCR: {cert.estimate.jcr_number}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {cert.metadata?.pdf_url && (
                        <Button variant="outline" size="sm" asChild>
                          <a href={cert.metadata.pdf_url} target="_blank" rel="noopener noreferrer">
                            <Download className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                      <Link href={`/dashboard/marketing/certificates/${cert.id}`}>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                      {cert.status === "draft" && (
                        <Link href={`/dashboard/marketing/certificates/${cert.id}/edit`}>
                          <Button variant="outline" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-blue-50/50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-900 flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            Certificate Information
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-blue-800 space-y-2">
          <p>• Certificates can only be created from approved estimates</p>
          <p>• Each certificate requires Managing Director signature for authorization</p>
          <p>• Certificates are typically valid for 12 months from issue date</p>
          <p>• Generated certificates are automatically saved and can be downloaded</p>
        </CardContent>
      </Card>
    </div>
  )
}
