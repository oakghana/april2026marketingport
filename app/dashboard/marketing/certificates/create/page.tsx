"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"
import { ArrowLeft, Upload, Loader2, FileText, AlertCircle, CheckCircle2 } from "lucide-react"
import { format, addYears } from "date-fns"
import Image from "next/image"

interface Estimate {
  id: string
  estimate_number: string
  client_name: string
  location_name?: string
  gps_address?: string
  house_number?: string
  total_amount: number
  status: string
  ho_marketing_approval_status: string
  jcr_number?: string
  created_at: string
}

export default function CreateCertificatePage() {
  const router = useRouter()
  const { user } = useAuth()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [estimates, setEstimates] = useState<Estimate[]>([])
  const [selectedEstimateId, setSelectedEstimateId] = useState("")
  const [selectedEstimate, setSelectedEstimate] = useState<Estimate | null>(null)
  
  // Form fields
  const [servicesEffectiveFrom, setServicesEffectiveFrom] = useState(format(new Date(), "yyyy-MM-dd"))
  const [servicesEffectiveTo, setServicesEffectiveTo] = useState(format(addYears(new Date(), 1), "yyyy-MM-dd"))
  const [clientName, setClientName] = useState("")
  const [clientContact, setClientContact] = useState("")
  const [clientEmail, setClientEmail] = useState("")
  const [location, setLocation] = useState("")
  const [houseNumber, setHouseNumber] = useState("")
  const [servicesDescription, setServicesDescription] = useState("")
  
  // MD Signature
  const [signatureFile, setSignatureFile] = useState<File | null>(null)
  const [signaturePreview, setSignaturePreview] = useState<string | null>(null)
  const [uploadingSignature, setUploadingSignature] = useState(false)

  useEffect(() => {
    fetchEstimates()
  }, [])

  useEffect(() => {
    if (selectedEstimateId) {
      const estimate = estimates.find((e) => e.id === selectedEstimateId)
      if (estimate) {
        setSelectedEstimate(estimate)
        setClientName(estimate.client_name || "")
        setLocation(estimate.location_name || "")
        setHouseNumber(estimate.house_number || "")
      }
    }
  }, [selectedEstimateId, estimates])

  const fetchEstimates = async () => {
    try {
      // Fetch approved estimates with JCR numbers that don't have certificates yet
      const response = await fetch("/api/estimates?status=approved&has_jcr=true&no_certificate=true")
      const data = await response.json()

      console.log("[Create Certificate] Fetched estimates:", data)

      if (data.success) {
        setEstimates(data.data || [])
      } else {
        throw new Error(data.error || "Failed to load estimates")
      }
    } catch (error: any) {
      console.error("[Create Certificate] Error:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to load estimates",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSignatureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast({
          title: "Invalid File",
          description: "Please upload an image file",
          variant: "destructive",
        })
        return
      }

      // Validate file size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: "Please upload an image smaller than 2MB",
          variant: "destructive",
        })
        return
      }

      setSignatureFile(file)
      
      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setSignaturePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedEstimateId) {
      toast({
        title: "Missing Information",
        description: "Please select an estimate",
        variant: "destructive",
      })
      return
    }

    if (!signatureFile) {
      toast({
        title: "Missing Signature",
        description: "Please upload the Managing Director's signature",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)

    try {
      // Upload signature first
      const formData = new FormData()
      formData.append("signature", signatureFile)
      formData.append("type", "md_signature")

      setUploadingSignature(true)
      const uploadResponse = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      })

      const uploadData = await uploadResponse.json()
      if (!uploadResponse.ok) {
        throw new Error(uploadData.error || "Failed to upload signature")
      }

      const signatureUrl = uploadData.url

      // Create certificate
      const certificateData = {
        estimate_id: selectedEstimateId,
        services_effective_from: servicesEffectiveFrom,
        services_effective_to: servicesEffectiveTo,
        client_name: clientName,
        client_contact: clientContact,
        client_email: clientEmail,
        location,
        house_number: houseNumber,
        services_description: servicesDescription,
        managing_director_signature_url: signatureUrl,
        service_against: [], // Will be populated from estimate
        chemical_treatments: [], // Will be populated from estimate
      }

      const response = await fetch("/api/marketing/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(certificateData),
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: "Success",
          description: "Certificate created successfully",
        })
        router.push("/dashboard/marketing/certificates")
      } else {
        throw new Error(data.error || "Failed to create certificate")
      }
    } catch (error: any) {
      console.error("[Create Certificate] Error:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to create certificate",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
      setUploadingSignature(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/marketing/certificates">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Create Certificate</h1>
          <p className="text-muted-foreground">Generate a new certificate from an approved estimate</p>
        </div>
      </div>

      {estimates.length === 0 ? (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardHeader>
            <CardTitle className="text-amber-900 flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              No Estimates Available
            </CardTitle>
            <CardDescription className="text-amber-800">
              There are no approved estimates with JCR numbers available for certificate generation. 
              Certificates can only be generated for estimates that have been approved and assigned a JCR number.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-amber-700 mb-4">
              To generate a certificate, ensure the estimate has:
            </p>
            <ul className="list-disc list-inside text-sm text-amber-700 space-y-1 mb-4">
              <li>Status: Approved</li>
              <li>JCR Number assigned</li>
              <li>No existing certificate</li>
            </ul>
            <Link href="/dashboard/estimates">
              <Button>View All Estimates</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Select Estimate</CardTitle>
              <CardDescription>Choose an approved estimate to generate a certificate for</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="estimate">Estimate *</Label>
                <Select value={selectedEstimateId} onValueChange={setSelectedEstimateId} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an estimate..." />
                  </SelectTrigger>
                  <SelectContent>
                    {estimates.map((est) => (
                      <SelectItem key={est.id} value={est.id}>
                        {est.estimate_number} - {est.client_name} - JCR: {est.jcr_number} (₵{est.total_amount.toLocaleString()})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedEstimate && (
                <div className="rounded-lg border bg-blue-50/50 p-4 space-y-2 text-sm">
                  <p className="font-semibold text-blue-900">Selected Estimate Details</p>
                  <div className="grid grid-cols-2 gap-2 text-blue-800">
                    <span>Estimate Number:</span>
                    <span className="font-medium">{selectedEstimate.estimate_number}</span>
                    <span>Total Amount:</span>
                    <span className="font-medium">₵{selectedEstimate.total_amount.toLocaleString()}</span>
                    <span>JCR Number:</span>
                    <span className="font-medium">{selectedEstimate.jcr_number || "Not assigned"}</span>
                    <span>Status:</span>
                    <span className="font-medium capitalize">{selectedEstimate.ho_marketing_approval_status || selectedEstimate.status}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Certificate Details</CardTitle>
              <CardDescription>Edit the certificate information before generation</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="effective-from">Services Effective From *</Label>
                  <Input
                    id="effective-from"
                    type="date"
                    value={servicesEffectiveFrom}
                    onChange={(e) => setServicesEffectiveFrom(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="effective-to">Services Effective To *</Label>
                  <Input
                    id="effective-to"
                    type="date"
                    value={servicesEffectiveTo}
                    onChange={(e) => setServicesEffectiveTo(e.target.value)}
                    min={servicesEffectiveFrom}
                    required
                  />
                  <p className="text-xs text-muted-foreground">Typically 12 months validity period</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="client-name">Name of Client *</Label>
                <Input
                  id="client-name"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Enter client name"
                  required
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="client-contact">Client Contact</Label>
                  <Input
                    id="client-contact"
                    value={clientContact}
                    onChange={(e) => setClientContact(e.target.value)}
                    placeholder="Enter phone number"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="client-email">Client Email</Label>
                  <Input
                    id="client-email"
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="Enter email address"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Location *</Label>
                <Input
                  id="location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Enter location/address"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="house-number">House Number</Label>
                <Input
                  id="house-number"
                  value={houseNumber}
                  onChange={(e) => setHouseNumber(e.target.value)}
                  placeholder="Enter house number"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="services">Services Description</Label>
                <Textarea
                  id="services"
                  value={servicesDescription}
                  onChange={(e) => setServicesDescription(e.target.value)}
                  placeholder="Describe the services covered by this certificate..."
                  rows={4}
                />
                <p className="text-xs text-muted-foreground">
                  This will be auto-populated from the estimate services
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Managing Director Signature *</CardTitle>
              <CardDescription>Upload the scanned signature for certificate authorization</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="signature">Signature Image *</Label>
                <Input
                  id="signature"
                  type="file"
                  accept="image/*"
                  onChange={handleSignatureChange}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  PNG, JPG or JPEG format. Maximum size: 2MB. Clear scanned signature works best.
                </p>
              </div>

              {signaturePreview && (
                <div className="rounded-lg border p-4 bg-gray-50">
                  <p className="text-sm font-medium mb-2">Signature Preview:</p>
                  <div className="relative w-full max-w-md h-32 bg-white rounded border">
                    <Image
                      src={signaturePreview}
                      alt="MD Signature Preview"
                      fill
                      className="object-contain p-2"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex gap-4 justify-end">
            <Link href="/dashboard/marketing/certificates">
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </Link>
            <Button type="submit" disabled={submitting || uploadingSignature}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {uploadingSignature ? "Uploading Signature..." : "Creating Certificate..."}
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Create Certificate
                </>
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
