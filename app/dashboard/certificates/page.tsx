"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { 
  Search,
  Eye,
  Download,
  Printer,
  FileText,
  Loader2,
  Award
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface ServiceCertificate {
  id: string
  certificate_number: string
  estimate_id: string
  client_name: string
  client_location: string | null
  services_effective_from: string
  services_effective_to: string
  status: string
  created_at: string
  metadata?: {
    estimate_number?: string
    jcr_number?: string
  }
}

export default function CertificatesPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [certificates, setCertificates] = useState<ServiceCertificate[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  useEffect(() => {
    fetchCertificates()
  }, [])

  const fetchCertificates = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/service-certificates')
      
      if (!response.ok) {
        throw new Error("Failed to fetch certificates")
      }
      
      const result = await response.json()
      
      if (result.success) {
        setCertificates(result.data || [])
      }
    } catch (error: any) {
      console.error("Error fetching certificates:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load certificates"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async (certificateId: string, certificateNumber: string) => {
    setDownloadingId(certificateId)
    try {
      const response = await fetch(`/api/service-certificates/${certificateId}/pdf`)
      
      if (!response.ok) {
        throw new Error("Failed to generate PDF")
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${certificateNumber}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      
      toast({
        title: "Download Complete",
        description: `Certificate ${certificateNumber} downloaded successfully`
      })
    } catch (error: any) {
      console.error("Download error:", error)
      toast({
        variant: "destructive",
        title: "Download Failed",
        description: error.message || "Failed to download certificate"
      })
    } finally {
      setDownloadingId(null)
    }
  }

  const handlePrint = (certificateId: string) => {
    window.open(
      `/api/service-certificates/${certificateId}/pdf`,
      '_blank',
      'width=1200,height=800'
    )
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      draft: "secondary",
      prepared: "default",
      approved: "default",
      issued: "default",
    }
    return <Badge variant={variants[status] || "secondary"}>{status}</Badge>
  }

  const filteredCertificates = certificates.filter(cert => 
    cert.certificate_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cert.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cert.metadata?.jcr_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cert.metadata?.estimate_number?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="container py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Award className="h-8 w-8" />
            Service Certificates
          </h1>
          <p className="text-muted-foreground mt-1">
            View and manage all service certificates
          </p>
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle>Search Certificates</CardTitle>
          <CardDescription>
            Search by certificate number, client name, JCR number, or estimate number
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search certificates..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Certificates Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Certificates ({filteredCertificates.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
                <p className="text-muted-foreground">Loading certificates...</p>
              </div>
            </div>
          ) : filteredCertificates.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Certificates Found</h3>
              <p className="text-muted-foreground">
                {searchTerm 
                  ? "No certificates match your search criteria" 
                  : "No certificates have been generated yet"}
              </p>
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Certificate #</TableHead>
                    <TableHead>JCR #</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Valid From</TableHead>
                    <TableHead>Valid To</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCertificates.map((cert) => (
                    <TableRow key={cert.id}>
                      <TableCell className="font-medium">
                        {cert.certificate_number}
                      </TableCell>
                      <TableCell>
                        {cert.metadata?.jcr_number ? (
                          <Badge variant="outline">{cert.metadata.jcr_number}</Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </TableCell>
                      <TableCell>{cert.client_name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {cert.client_location || '-'}
                      </TableCell>
                      <TableCell className="text-sm">
                        {format(new Date(cert.services_effective_from), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell className="text-sm">
                        {format(new Date(cert.services_effective_to), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(cert.status)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push(`/dashboard/certificates/${cert.estimate_id}`)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handlePrint(cert.id)}
                          >
                            <Printer className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownload(cert.id, cert.certificate_number)}
                            disabled={downloadingId === cert.id}
                          >
                            {downloadingId === cert.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Download className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
