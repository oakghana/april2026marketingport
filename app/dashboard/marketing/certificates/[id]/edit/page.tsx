"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ArrowLeft, Save, X, Upload } from "lucide-react"
import { toast } from "sonner"
import Image from "next/image"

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
}

export default function EditCertificatePage() {
  const params = useParams()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [certificate, setCertificate] = useState<Certificate | null>(null)
  const [formData, setFormData] = useState({
    issue_date: "",
    expiry_date: "",
    client_name: "",
    location: "",
    gps_coordinates: "",
    house_number: "",
    services_description: ""
  })
  const [signatureFile, setSignatureFile] = useState<File | null>(null)
  const [signaturePreview, setSignaturePreview] = useState<string | null>(null)

  useEffect(() => {
    fetchCertificate()
  }, [params.id])

  const fetchCertificate = async () => {
    try {
      const response = await fetch(`/api/marketing/certificates/${params.id}`)
      if (!response.ok) throw new Error("Failed to fetch certificate")
      
      const data = await response.json()
      
      if (data.status !== 'draft') {
        toast.error("Only draft certificates can be edited")
        router.push(`/dashboard/marketing/certificates/${params.id}`)
        return
      }

      setCertificate(data)
      setFormData({
        issue_date: data.issue_date || "",
        expiry_date: data.expiry_date || "",
        client_name: data.client_name || "",
        location: data.location || "",
        gps_coordinates: data.gps_coordinates || "",
        house_number: data.house_number || "",
        services_description: data.services_description || ""
      })
      setSignaturePreview(data.managing_director_signature_url)
    } catch (error) {
      console.error("Error fetching certificate:", error)
      toast.error("Failed to load certificate")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSignatureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file")
      return
    }

    // Validate file size (2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error("File size must be less than 2MB")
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      let signatureUrl = certificate?.managing_director_signature_url

      // Upload new signature if changed
      if (signatureFile) {
        const signatureFormData = new FormData()
        signatureFormData.append("file", signatureFile)

        const uploadResponse = await fetch("/api/upload", {
          method: "POST",
          body: signatureFormData
        })

        if (!uploadResponse.ok) {
          throw new Error("Failed to upload signature")
        }

        const uploadData = await uploadResponse.json()
        signatureUrl = uploadData.url
      }

      // Update certificate
      const updateData = {
        ...formData,
        managing_director_signature_url: signatureUrl
      }

      const response = await fetch(`/api/marketing/certificates/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData)
      })

      if (!response.ok) {
        throw new Error("Failed to update certificate")
      }

      toast.success("Certificate updated successfully")
      router.push(`/dashboard/marketing/certificates/${params.id}`)
    } catch (error) {
      console.error("Error updating certificate:", error)
      toast.error("Failed to update certificate")
    } finally {
      setSaving(false)
    }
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
              <h3 className="text-lg font-semibold mb-2">Certificate Not Found</h3>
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
    <div className="container py-8">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" asChild>
            <Link href={`/dashboard/marketing/certificates/${params.id}`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Edit Certificate</h1>
            <p className="text-muted-foreground">{certificate.certificate_number}</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Certificate Details</CardTitle>
            <CardDescription>
              Update the certificate information below
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Dates */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="issue_date">Issue Date *</Label>
                <Input
                  id="issue_date"
                  name="issue_date"
                  type="date"
                  value={formData.issue_date}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expiry_date">Expiry Date *</Label>
                <Input
                  id="expiry_date"
                  name="expiry_date"
                  type="date"
                  value={formData.expiry_date}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            {/* Client Information */}
            <div className="space-y-2">
              <Label htmlFor="client_name">Client Name *</Label>
              <Input
                id="client_name"
                name="client_name"
                value={formData.client_name}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                placeholder="e.g., Accra, Ghana"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="house_number">House Number</Label>
                <Input
                  id="house_number"
                  name="house_number"
                  value={formData.house_number}
                  onChange={handleInputChange}
                  placeholder="e.g., H/No. 123"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gps_coordinates">GPS Coordinates</Label>
                <Input
                  id="gps_coordinates"
                  name="gps_coordinates"
                  value={formData.gps_coordinates}
                  onChange={handleInputChange}
                  placeholder="e.g., GA-123-4567"
                />
              </div>
            </div>

            {/* Services Description */}
            <div className="space-y-2">
              <Label htmlFor="services_description">Services Description</Label>
              <Textarea
                id="services_description"
                name="services_description"
                value={formData.services_description}
                onChange={handleInputChange}
                rows={4}
                placeholder="Describe the services provided..."
              />
            </div>

            {/* MD Signature Upload */}
            <div className="space-y-2">
              <Label htmlFor="signature">Managing Director's Signature</Label>
              <div className="flex items-center gap-4">
                <Input
                  id="signature"
                  type="file"
                  accept="image/*"
                  onChange={handleSignatureChange}
                  className="flex-1"
                />
                <Upload className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-xs text-muted-foreground">
                Upload a clear image of the MD's signature (max 2MB)
              </p>
              {signaturePreview && (
                <div className="mt-4 border rounded-lg p-4 bg-muted/50 inline-block">
                  <p className="text-sm font-medium mb-2">Signature Preview:</p>
                  <img 
                    src={signaturePreview} 
                    alt="Signature preview" 
                    className="h-24 w-auto"
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-4 justify-end">
          <Button 
            type="button" 
            variant="outline" 
            onClick={() => router.push(`/dashboard/marketing/certificates/${params.id}`)}
          >
            <X className="mr-2 h-4 w-4" />
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>
    </div>
  )
}
