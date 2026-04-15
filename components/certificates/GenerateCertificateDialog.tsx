"use client"

import { useMemo, useState, type ReactNode, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { useToast } from "@/hooks/use-toast"
import { CertificateStatusBadge } from "@/components/certificates/CertificateStatusBadge"
import { Loader2, CalendarDays, Mail, Phone, MapPin } from "lucide-react"

const SERVICE_TYPES = [
  { id: "SPRAYING", label: "Spraying", value: "COMPOUND SPRAYING" },
  { id: "FOGGING", label: "Fogging", value: "FUMIGATION" },
  { id: "FUMIGATION", label: "Fumigation", value: "FUMIGATION" },
  { id: "DERRATING", label: "Derrating", value: "DERRATING" },
  { id: "TERMITE", label: "Termite Control", value: "TERMITE CONTROL" },
]

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "prepared", label: "Prepared" },
  { value: "pending", label: "Pending Approval" },
]

interface GenerateCertificateDialogProps {
  trigger?: ReactNode
  estimateId: string
  estimateNumber?: string | null
  clientName?: string | null
  clientEmail?: string | null
  clientContact?: string | null
  clientLocation?: string | null
  houseNumber?: string | null
  defaultEffectiveFrom?: string | null
  defaultEffectiveTo?: string | null
  defaultServiceAgainst?: string[]
  defaultNotes?: string | null
  onCreated?: (certificate: any, meta?: { alreadyExists?: boolean }) => void
  redirectOnSuccess?: boolean
  existingCertificate?: any // For regenerating
  mode?: "create" | "regenerate"
}

const formatDateInput = (value?: string | null) => {
  if (!value) {
    return new Date().toISOString().slice(0, 10)
  }
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString().slice(0, 10)
  }
  return parsed.toISOString().slice(0, 10)
}

const addMonths = (value: string, months = 3) => {
  const parsed = new Date(value)
  parsed.setMonth(parsed.getMonth() + months)
  return parsed.toISOString().slice(0, 10)
}

const parseListInput = (value: string) => {
  return value
    .split(/[\n,]/)
    .map((entry) => entry.trim())
    .filter(Boolean)
}

export function GenerateCertificateDialog({
  trigger,
  estimateId,
  estimateNumber,
  clientName,
  clientEmail,
  clientContact,
  clientLocation,
  houseNumber,
  defaultEffectiveFrom,
  defaultEffectiveTo,
  defaultServiceAgainst,
  defaultNotes,
  onCreated,
  redirectOnSuccess = true,
  existingCertificate,
  mode = "create",
}: GenerateCertificateDialogProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formState, setFormState] = useState(() => {
    const effectiveFrom = formatDateInput(defaultEffectiveFrom)
    return {
      servicesEffectiveFrom: effectiveFrom,
      servicesEffectiveTo: defaultEffectiveTo ? formatDateInput(defaultEffectiveTo) : addMonths(effectiveFrom),
      clientEmail: clientEmail || "",
      clientContact: clientContact || "",
      clientLocation: clientLocation || "",
      houseNumber: houseNumber || "",
      notes: defaultNotes || "",
      serviceAgainstInput: (defaultServiceAgainst || []).join(", "),
      selectedServices: defaultServiceAgainst || [],
      mdSignatureUrl: "",
      templateStyle: "classic" as "classic" | "modern" | "formal",
    }
  })

  useEffect(() => {
    if (!open) return
    const effectiveFrom = formatDateInput(defaultEffectiveFrom)
    setFormState({
      servicesEffectiveFrom: effectiveFrom,
      servicesEffectiveTo: defaultEffectiveTo ? formatDateInput(defaultEffectiveTo) : addMonths(effectiveFrom),
      clientEmail: clientEmail || "",
      clientContact: clientContact || "",
      clientLocation: clientLocation || "",
      houseNumber: houseNumber || "",
      notes: defaultNotes || "",
      serviceAgainstInput: (defaultServiceAgainst || []).join(", "),
      selectedServices: defaultServiceAgainst || [],
      templateStyle: "classic" as "classic" | "modern" | "formal",
    })
  }, [open, clientEmail, clientContact, clientLocation, houseNumber, defaultEffectiveFrom, defaultEffectiveTo, defaultNotes, defaultServiceAgainst])

  const serviceAgainstList = useMemo(() => {
    if (formState.serviceAgainstInput.trim().length === 0) {
      return []
    }
    return parseListInput(formState.serviceAgainstInput)
  }, [formState.serviceAgainstInput])

  const handleInputChange = (field: string, value: string) => {
    setFormState((prev) => ({ ...prev, [field]: value }))
  }

  const handleServiceToggle = (serviceValue: string, checked: boolean) => {
    setFormState((prev) => {
      const newServices = checked
        ? [...prev.selectedServices, serviceValue]
        : prev.selectedServices.filter((s) => s !== serviceValue)
      return { ...prev, selectedServices: newServices }
    })
  }

  const handleSubmit = async (event?: React.FormEvent) => {
    event?.preventDefault()
    
    // CRITICAL: Log estimateId at dialog level
    console.log("[GenerateCertificateDialog] SUBMIT START:", {
      estimateId,
      estimateIdType: typeof estimateId,
      estimateIdValue: JSON.stringify(estimateId),
      isUndefined: estimateId === undefined,
      isNull: estimateId === null,
      isString: typeof estimateId === 'string',
      stringValue: String(estimateId)
    })
    
    if (!estimateId) {
      toast({ variant: "destructive", title: "Estimate missing", description: "Unable to determine estimate ID" })
      return
    }

    // Check for "undefined" string
    if (estimateId === 'undefined' || String(estimateId) === 'undefined') {
      console.error("[GenerateCertificateDialog] ESTIMATE ID IS STRING 'undefined'")
      toast({ 
        variant: "destructive", 
        title: "Invalid Estimate ID", 
        description: "Estimate ID is undefined. Cannot create certificate." 
      })
      return
    }

    setSaving(true)
    try {
      const payload: any = {
        estimateId,
        servicesEffectiveFrom: formState.servicesEffectiveFrom,
        servicesEffectiveTo: formState.servicesEffectiveTo,
        clientEmail: formState.clientEmail,
        clientContact: formState.clientContact,
        clientLocation: formState.clientLocation,
        houseNumber: formState.houseNumber,
        notes: formState.notes,
        serviceAgainst: formState.selectedServices.length > 0 ? formState.selectedServices : serviceAgainstList,
        templateStyle: formState.templateStyle,
      }
      
      console.log("[GenerateCertificateDialog] PAYLOAD BEFORE SEND:", JSON.stringify(payload, null, 2))
      
      // Only include mdSignatureUrl if it has a value
      if (formState.mdSignatureUrl && formState.mdSignatureUrl.trim()) {
        payload.mdSignatureUrl = formState.mdSignatureUrl
      }

      const url = mode === "regenerate" && existingCertificate?.id 
        ? `/api/service-certificates/${existingCertificate.id}`
        : "/api/service-certificates"
      const method = mode === "regenerate" ? "PUT" : "POST"
      
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to create certificate")
      }

      const alreadyExists = Boolean(data.alreadyExists)
      const createdCertificate = data.data

      toast({
        title: alreadyExists ? "Certificate already exists" : "Certificate ready",
        description: alreadyExists
          ? "Opening the existing certificate for review."
          : "We created a draft certificate using the estimate details.",
      })

      onCreated?.(createdCertificate, { alreadyExists })
      setOpen(false)

      if (redirectOnSuccess && createdCertificate?.id) {
        router.push(`/dashboard/marketing/certificates/${createdCertificate.id}`)
      }
    } catch (error: any) {
      console.error("[Certificates] create error", error)
      toast({ variant: "destructive", title: "Certificate error", description: error.message || "Unable to create certificate" })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm">
            Generate Certificate
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>{mode === "regenerate" ? "Update Certificate" : "Generate Certificate"}</DialogTitle>
            <DialogDescription>
              {mode === "regenerate" 
                ? `Update certificate ${existingCertificate?.certificate_number || "details"} with new information.`
                : `Build a draft service certificate using estimate ${estimateNumber || "details"}. You can fine-tune client and service information before saving.`
              }
            </DialogDescription>
          </DialogHeader>

          <section className="grid gap-4 rounded-lg border bg-muted/40 p-4 text-sm">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <p className="text-xs text-muted-foreground">Estimate</p>
                <p className="font-semibold">{estimateNumber || estimateId}</p>
              </div>
              <Separator orientation="vertical" className="h-6" />
              <div>
                <p className="text-xs text-muted-foreground">Client</p>
                <p className="font-medium">{clientName || "Unknown client"}</p>
              </div>
              <CertificateStatusBadge status={formState.status} size="sm" className="ml-auto" />
            </div>
            <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
              {clientEmail && (
                <p className="flex items-center gap-2"><Mail className="h-4 w-4" />{clientEmail}</p>
              )}
              {clientContact && (
                <p className="flex items-center gap-2"><Phone className="h-4 w-4" />{clientContact}</p>
              )}
              {clientLocation && (
                <p className="flex items-center gap-2"><MapPin className="h-4 w-4" />{clientLocation}</p>
              )}
            </div>
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="servicesEffectiveFrom">Services Effective From</Label>
              <div className="relative">
                <Input
                  id="servicesEffectiveFrom"
                  type="date"
                  value={formState.servicesEffectiveFrom}
                  onChange={(event) => handleInputChange("servicesEffectiveFrom", event.target.value)}
                  required
                />
                <CalendarDays className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="servicesEffectiveTo">Services Effective To</Label>
              <div className="relative">
                <Input
                  id="servicesEffectiveTo"
                  type="date"
                  value={formState.servicesEffectiveTo}
                  onChange={(event) => handleInputChange("servicesEffectiveTo", event.target.value)}
                  required
                />
                <CalendarDays className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="templateStyle">Certificate Template Style</Label>
            <Select value={formState.templateStyle} onValueChange={(value) => handleInputChange("templateStyle", value)}>
              <SelectTrigger id="templateStyle">
                <SelectValue placeholder="Choose template style" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="classic">
                  <div className="flex flex-col">
                    <span className="font-semibold">Classic</span>
                    <span className="text-xs text-muted-foreground">Traditional design with centered header and elegant borders</span>
                  </div>
                </SelectItem>
                <SelectItem value="modern">
                  <div className="flex flex-col">
                    <span className="font-semibold">Modern</span>
                    <span className="text-xs text-muted-foreground">Clean, minimal design with side logo and gradient accents</span>
                  </div>
                </SelectItem>
                <SelectItem value="formal">
                  <div className="flex flex-col">
                    <span className="font-semibold">Formal</span>
                    <span className="text-xs text-muted-foreground">Professional layout with letterhead style and signature blocks</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="clientEmail">Client Email</Label>
              <Input
                id="clientEmail"
                type="email"
                placeholder="client@example.com"
                value={formState.clientEmail}
                onChange={(event) => handleInputChange("clientEmail", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="clientContact">Client Contact</Label>
              <Input
                id="clientContact"
                placeholder="+233..."
                value={formState.clientContact}
                onChange={(event) => handleInputChange("clientContact", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="clientLocation">Client Location</Label>
              <Input
                id="clientLocation"
                placeholder="Accra Central"
                value={formState.clientLocation}
                onChange={(event) => handleInputChange("clientLocation", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="houseNumber">House / GPS Address</Label>
              <Input
                id="houseNumber"
                placeholder="GA-105-8378"
                value={formState.houseNumber}
                onChange={(event) => handleInputChange("houseNumber", event.target.value)}
              />
            </div>
          </div>

          {/* Job Description section removed - not needed for certificates */}

          <div className="space-y-2">
            <Label htmlFor="serviceAgainst">Additional Services/Pests (Optional)</Label>
            <Textarea
              id="serviceAgainst"
              rows={2}
              placeholder="Other pests e.g. Cockroaches, Ants, etc."
              value={formState.serviceAgainstInput}
              onChange={(event) => handleInputChange("serviceAgainstInput", event.target.value)}
            />
            {serviceAgainstList.length > 0 && (
              <div className="flex flex-wrap gap-1 text-xs">
                {serviceAgainstList.map((item) => (
                  <Badge key={item} variant="secondary" className="text-[11px]">
                    {item}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Internal Notes (optional)</Label>
            <Textarea
              id="notes"
              rows={3}
              placeholder="Anything the certificates team should know"
              value={formState.notes}
              onChange={(event) => handleInputChange("notes", event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="mdSignature">Managing Director Signature (optional)</Label>
            <Input
              id="mdSignature"
              type="file"
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) {
                  const reader = new FileReader()
                  reader.onloadend = () => {
                    handleInputChange("mdSignatureUrl", reader.result as string)
                  }
                  reader.readAsDataURL(file)
                }
              }}
              className="cursor-pointer"
            />
            <p className="text-xs text-muted-foreground">Upload MD signature image (PNG, JPG). This will appear on the final certificate.</p>
          </div>

          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={formState.status} onValueChange={(value) => handleInputChange("status", value)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Draft" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Preparing...
                </>
              ) : (
                "Create Certificate"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
