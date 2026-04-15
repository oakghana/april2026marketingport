"use client"

import { useState, useEffect, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { ArrowLeft, Edit, FileText, DollarSign, Calendar, MapPin, User, Building, Trash2, Package, Printer, Download, Sparkles, ShieldCheck, Copy, Eye, AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"
import { normalizeRoleName } from "@/lib/roles"
import EstimateEmailDialog from "@/components/estimates/EstimateEmailDialog"
import { GenerateCertificateDialog } from "@/components/certificates/GenerateCertificateDialog"
import { CertificateStatusBadge } from "@/components/certificates/CertificateStatusBadge"

// Add print styles
const printStyles = `
  @media print {
    @page {
      size: A4 landscape;
      margin: 10mm 15mm;
    }
    body {
      print-color-adjust: exact;
      -webkit-print-color-adjust: exact;
    }
    /* Hide all UI elements when printing */
    .print\\:hidden,
    header,
    nav,
    button,
    .no-print,
    [role="dialog"],
    .sidebar,
    .action-bar {
      display: none !important;
    }
    /* Ensure only the estimate content shows */
    .estimate-content {
      margin: 0 !important;
      padding: 0 !important;
    }
  }
`

interface EstimateItem {
  id: string
  name?: string
  chemical_name?: string
  chemical?: string
  service_name?: string
  type?: 'service' | 'chemical'
  unit?: string
  uom?: string
  unit_of_measure?: string
  quantity?: number
  qty?: number
  unit_price?: number
  rate?: number
  unit_cost?: number
  price?: number
  total_price?: number
  total?: number
  total_cost?: number
  notes?: string
}

interface EstimateData {
  id: string
  jcr_number: string
  status: string
  client_name: string
  client_email: string
  business_name?: string
  location: string
  created_date: string
  approved_date?: string
  total_amount: number
  discount_percentage: number
  commission_percentage: number
  final_amount: number
  notes?: string
  items: EstimateItem[]
  request_details: {
    property_type: string
    service_frequency: string
    pest_types: string[]
    treatment_areas: string[]
    special_requirements?: string
  }
  created_by: {
    name: string
    role: string
    location: string
  }
  approved_by?: {
    name: string
    role: string
    date: string
  }
  invoice_generated: boolean
  invoice_id?: string
  invoice_date?: string
}

interface ServiceCertificate {
  id: string
  certificate_number: string
  status: string
  services_effective_from?: string | null
  services_effective_to?: string | null
  service_against?: string[]
  chemical_treatments?: {
    name?: string
    against?: string
    rate?: number
    unit?: string
    quantity?: number
    amount?: number
  }[]
  client_location?: string | null
  client_name?: string | null
  created_at?: string | null
  updated_at?: string | null
  notes?: string | null
}

export default function EstimateViewPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const { user } = useAuth()
  const [estimate, setEstimate] = useState<EstimateData | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [lineItems, setLineItems] = useState<any[]>([])
  const [lineItemsLoading, setLineItemsLoading] = useState(false)
  const [certificate, setCertificate] = useState<ServiceCertificate | null>(null)
  const [certificateLoading, setCertificateLoading] = useState(true)
  const [certificateError, setCertificateError] = useState<string | null>(null)
  const [creatingCertificate, setCreatingCertificate] = useState(false)
  const certificateSectionRef = useRef<HTMLDivElement | null>(null)

  const estimateId = params?.id as string
  const normalizedUserRole = normalizeRoleName(user?.role_name)

  // Check if user is accounts staff
  const isAccountsStaff = normalizedUserRole.includes('accounts')
  const canGenerateCertificateRole = [
    "admin",
    "director",
    "marketing-head",
    "marketing-head-office",
    "marketing-staff",
    "marketing-staff-ho",
    "regional-marketing",
    "hod",
  ].includes(normalizedUserRole)

  // Allow certificate generation if:
  // 1. User has the right role AND estimate has JCR number
  // 2. OR user is the creator of the estimate with JCR (regardless of role)
  // Note: JCR added estimates automatically go to raise invoice, so approval status is not needed
  const isEstimateCreator = estimate?.prepared_by === user?.id
  const canGenerateCertificate = (
    (canGenerateCertificateRole || isEstimateCreator) && 
    !!estimate?.jcr_number
  )

  // Determine edit and delete permissions
  const canEdit = estimate && !estimate.invoice_generated && (
    normalizedUserRole === 'marketing-head-office' ||
    normalizedUserRole === 'regional-marketing' ||
    normalizedUserRole === 'admin'
  )
  
  const canDelete = estimate && !estimate.invoice_generated && (
    normalizedUserRole === 'marketing-head-office' ||
    normalizedUserRole === 'admin'
  )

  useEffect(() => {
    if (estimateId) {
      fetchEstimate()
      // Fetch JCR line items if user is accounts staff
      if (isAccountsStaff) {
        fetchLineItems()
      }
    }
  }, [estimateId, isAccountsStaff])

  useEffect(() => {
    if (!estimateId || !canGenerateCertificate) {
      setCertificateLoading(false)
      return
    }
    fetchCertificate()
  }, [estimateId, canGenerateCertificate])

  const fetchEstimate = async () => {
    try {
      const response = await fetch(`/api/pest-control-estimates/${estimateId}`)
      const result = await response.json()

      console.log('📊 API Response:', result)

      if (result.success) {
        // Normalize API response to the UI's expected shape
        const d = result.data || {}
        
        // CRITICAL ACCESS CONTROL: Check viewing permissions
        const isCreator = d.prepared_by === user?.id
        const isMarketingHead = normalizedUserRole === 'marketing-head-office' || 
                                normalizedUserRole === 'marketing-head' ||
                                normalizedUserRole === 'hod'
        const isAccountsStaff = normalizedUserRole === 'accounts-head-office' || 
                                normalizedUserRole === 'accounts' || 
                                normalizedUserRole === 'regional-accounts'
        const canViewAnyEstimate = isMarketingHead || 
                                    isAccountsStaff ||
                                    normalizedUserRole === 'admin' || 
                                    normalizedUserRole === 'director'
        
        // Only restrict if NOT creator AND NOT authorized role
        if (!isCreator && !canViewAnyEstimate) {
          throw new Error('You do not have permission to view this estimate. Only the creator, marketing heads, accounts staff, or administrators can view estimates.')
        }
        
        console.log('📋 Raw data:', d)
        console.log('👤 Client name from API:', d.client_name)
        console.log('📧 Client email from API:', d.client_email)

        const mapped: any = {
          // Basic identifiers
          id: d.id,
          jcr_number: d.jcr_number || d.estimate_number || '',
          status: d.status || 'draft',
          // Client/business fields - API returns these directly
          client_name: d.client_name || '',
          client_email: d.client_email || '',
          client_phone: d.client_phone || '',
          business_name: d.business_name || d.client_name || '',
          // Dates
          created_date: d.created_date || d.created_at || new Date().toISOString(),
          approved_date: d.approved_date || null,
          // Monetary fields
          total_amount: d.total_amount || d.total_cost || 0,
          discount_percentage: d.discount_percentage || 0,
          commission_percentage: d.commission_percentage || d.commission_rate || 0,
          final_amount: d.total_amount || d.final_amount || 0,
          invoice_generated: d.invoice_generated || d.sent_to_accounts || false,
          invoice_id: d.invoice_id || d.invoice_generated_id || null,
          invoice_date: d.invoice_date || null,
          // Items: map chemicals_used / items / empty
          items: Array.isArray(d.items) && d.items.length > 0 ? d.items : (Array.isArray(d.chemicals_used) ? d.chemicals_used : []),
          // Request details: try to build from available fields
          request_details: d.request_details || {
            property_type: d.property_type || '',
            service_frequency: d.service_frequency || '',
            pest_types: d.pest_types || (d.pest_types_json || []),
            treatment_areas: d.treatment_areas || [],
            special_requirements: d.special_requirements || ''
          },
          // Created by / approved by
          created_by: d.created_by || { name: d.created_by_name || d.prepared_by_name || '', role: '', location: d.location_name || '' },
          approved_by: d.approved_by || null,
          // Location mapping used in UI
          location: d.location || d.location_name || d.location_type || 'HEAD OFFICE',
          // Preserve raw data for any fallback
          _raw: d,
          ...d,
        }

        console.log('✅ Final mapped estimate:', mapped)
        console.log('✅ Final client_name:', mapped.client_name)
        console.log('✅ Final business_name:', mapped.business_name)

        setEstimate(mapped)
      } else {
        throw new Error(result.error || 'Failed to fetch estimate')
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load estimate"
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchLineItems = async () => {
    setLineItemsLoading(true)
    try {
      const response = await fetch(`/api/pest-control-estimates/${estimateId}/line-items`)
      const result = await response.json()

      if (result.success) {
        setLineItems(result.lineItems || [])
      } else {
        console.error("Failed to fetch line items:", result.error)
      }
    } catch (error: any) {
      console.error("Error fetching line items:", error)
    } finally {
      setLineItemsLoading(false)
    }
  }

  const fetchCertificate = async () => {
    setCertificateLoading(true)
    setCertificateError(null)

    try {
      const search = new URLSearchParams({ estimateId: estimateId || "" })
      const response = await fetch(`/api/service-certificates?${search.toString()}`)
      const result = await response.json()

      if (response.ok && result?.data?.length) {
        setCertificate(result.data[0])
      } else {
        setCertificate(null)
        if (result?.error) {
          setCertificateError(result.error)
        }
      }
    } catch (error: any) {
      console.error("Failed to load certificate", error)
      setCertificateError(error?.message || "Unable to load certificate")
    } finally {
      setCertificateLoading(false)
    }
  }

  const handleCreateCertificate = async () => {
    if (!estimate || creatingCertificate) return

    // Allow certificate for approved or sent to accounts (including regional)
    const allowedStatuses = ["approved", "sent_to_accounts", "sent-to-accounts", "sent_to_regional_accounts", "sent-to-regional-accounts", "invoice_generated"]
    const currentStatus = (estimate.status || "").toLowerCase().replace(/-/g, "_")
    const statusMatches = allowedStatuses.some(s => s.replace(/-/g, "_").toLowerCase() === currentStatus)
    
    if (!statusMatches || !estimate.jcr_number) {
      toast({
        variant: "destructive",
        title: "Cannot generate certificate",
        description: !estimate.jcr_number 
          ? "A JCR number is required to generate certificates." 
          : `Estimates must be approved or sent to accounts. Current status: ${estimate.status}`
      })
      return
    }

    setCreatingCertificate(true)
    setCertificateError(null)

    try {
      const response = await fetch(`/api/service-certificates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estimateId }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result?.error || "Failed to create certificate")
      }

      const cert = result?.data || result
      setCertificate(cert)
      toast({
        title: "Certificate created",
        description: result.alreadyExists
          ? "Certificate already existed and has been loaded"
          : "Service certificate generated successfully",
      })

      if (!certificateSectionRef.current) return
      certificateSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" })
    } catch (error: any) {
      console.error("Create certificate failed", error)
      setCertificateError(error?.message || "Failed to create certificate")
      toast({
        title: "Certificate error",
        description: error?.message || "Unable to generate service certificate",
        variant: "destructive",
      })
    } finally {
      setCreatingCertificate(false)
    }
  }

  const handleDeleteEstimate = async () => {
    if (!estimate || estimate.invoice_generated) return

    const confirmed = confirm('Are you sure you want to delete this estimate? This action cannot be undone.')
    if (!confirmed) return

    setDeleting(true)
    try {
      const response = await fetch(`/api/estimates/${estimateId}`, {
        method: 'DELETE'
      })
      const result = await response.json()

      if (result.success) {
        toast({
          title: "Estimate Deleted",
          description: "The estimate has been successfully deleted"
        })
        router.push('/dashboard/estimates')
      } else {
        throw new Error(result.error || 'Failed to delete estimate')
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to delete estimate"
      })
    } finally {
      setDeleting(false)
    }
  }

  const handleGeneratePDF = async () => {
    if (!estimate) return
    
    try {
      toast({
        title: "Generating PDF",
        description: "Please wait while we create your PDF file..."
      })

      console.log("Calling PDF generation API...")
      const response = await fetch(`/api/pest-control-estimates/${estimateId}/pdf`, {
        method: "POST",
      })

      if (!response.ok) {
        let errorMessage = "Failed to generate PDF"

        try {
          const errorPayload = await response.json()
          if (errorPayload?.error) {
            errorMessage = errorPayload.error
          }
        } catch (parseError) {
          console.error("Failed to parse PDF error response", parseError)
        }

        throw new Error(errorMessage)
      }

      console.log('✅ PDF generated successfully')
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `Estimate_${estimate.estimate_number || estimate.jcr_number}_${new Date().toISOString().split('T')[0]}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)

      console.log('✅✅✅ PDF DOWNLOAD COMPLETED')

      toast({
        title: "Success!",
        description: "PDF file has been downloaded successfully"
      })
    } catch (error) {
      console.error("❌ PDF generation error:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate PDF. Please try again."
      })
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading estimate...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!estimate) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Estimate Not Found</h2>
            <p className="text-muted-foreground mb-4">The estimate you're looking for doesn't exist.</p>
            <Button onClick={() => router.push('/dashboard/estimates')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Estimates
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Calculate tax breakdown
  // Note: total_amount from the estimate is the line items total (Tax Exclusive base)
  const baseAmount = estimate.total_amount || 0
  const discountAmount = (baseAmount * (estimate.discount_percentage || 0)) / 100
  const afterDiscount = baseAmount - discountAmount
  const commissionAmount = (baseAmount * (estimate.commission_percentage || 0)) / 100
  const operationalCost = commissionAmount // Operational cost IS the commission
  // Sub Total = afterDiscount + commission (same as Tax Exclusive Total)
  const subTotal = afterDiscount + commissionAmount
  // Tax Exclusive Total is afterDiscount + commission
  const taxExclusive = subTotal
  // Apply taxes on the tax exclusive total with proper rounding
  const nhil = Number((taxExclusive * 0.025).toFixed(2))       // 2.5% NHIL
  const getfund = Number((taxExclusive * 0.025).toFixed(2))    // 2.5% GETFund
  const vat = Number((taxExclusive * 0.15).toFixed(2))         // 15% VAT
  const totalTax = Number((nhil + getfund + vat).toFixed(2))   // Total 20% (flat rate)
  const grandTotal = Number((taxExclusive + totalTax).toFixed(2))

  const CertificateStatusBadge = ({ status }: { status: string }) => {
    const variant = status === "approved" ? "default" : status === "issued" ? "secondary" : "outline"
    return (
      <Badge variant={variant} className="uppercase">
        {status}
      </Badge>
    )
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: printStyles }} />
      {/* Action Bar - Not printed */}
      <div className="container mx-auto p-6 space-y-4 print:hidden no-print action-bar">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="sm" onClick={() => router.push('/dashboard/estimates')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Estimates
            </Button>
            <div>
              <h1 className="text-3xl font-bold">Estimate {estimate.jcr_number}</h1>
              <p className="text-muted-foreground">
                Created on {new Date(estimate.created_date).toLocaleDateString()}
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <Badge variant={
              estimate.status === 'approved' ? 'default' :
              estimate.status === 'pending' ? 'secondary' : 'destructive'
            }>
              {estimate.status.charAt(0).toUpperCase() + estimate.status.slice(1)}
            </Badge>
            
            {estimate.invoice_generated && (
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                Invoice Generated
              </Badge>
            )}

            <EstimateEmailDialog
              estimateId={estimate.id}
              clientName={estimate.client_name}
              clientEmail={estimate.client_email}
              jcrNumber={estimate.jcr_number}
              businessName={estimate.business_name}
              onEmailSent={() => {
                toast({
                  title: "Email Sent",
                  description: "Estimate sent to client successfully"
                })
              }}
            />
            
            <Button 
              variant="outline" 
              onClick={handleGeneratePDF}
            >
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>

            <Button 
              variant="outline" 
              onClick={handleGeneratePDF}
            >
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>

            {canGenerateCertificate && (
              <Button
                variant="default"
                className="bg-primary text-primary-foreground"
                onClick={certificate 
                  ? () => window.open(`/api/service-certificates/${certificate.id}/pdf`, '_blank')
                  : handleCreateCertificate
                }
                disabled={creatingCertificate || certificateLoading}
              >
                <Sparkles className="h-4 w-4 mr-2" />
                {certificate ? "View Certificate" : creatingCertificate ? "Generating..." : "Generate Certificate"}
              </Button>
            )}
            
            {canEdit && (
              <Button 
                variant="outline" 
                onClick={() => router.push(`/dashboard/estimates/edit/${estimateId}`)}
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
            )}

            {canDelete && (
              <Button 
                variant="outline" 
                onClick={handleDeleteEstimate}
                disabled={deleting}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                {deleting ? 'Deleting...' : 'Delete'}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Professional Estimate Document - Printable */}
      <div 
        id="estimate-print-content"
        className="bg-white print:p-0 print:m-0 estimate-content" 
        style={{
          maxWidth: '297mm',
          margin: '0 auto',
          padding: '15mm 20mm',
        }}
      >
        {/* Company Header */}
        <div className="border-b-2 border-gray-800 pb-3 mb-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-4">
              {/* Company Logo */}
              <div className="flex-shrink-0">
                <img 
                  src="/images/cocobod-logo.png" 
                  alt="QCC Logo" 
                  className="w-20 h-20 object-contain"
                  onError={(e) => {
                    // Fallback if logo not found
                    e.currentTarget.style.display = 'none'
                  }}
                />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800 uppercase tracking-wide">QUALITY CONTROL COMPANY LIMITED</h1>
                <p className="text-sm text-gray-600 mt-1">(COCOBOD)</p>
                <div className="mt-2 text-xs text-gray-700 space-y-0.5">
                  <p>P.O BOX M54, ACCRA</p>
                  <p>www.qccgh.com / info@qccgh.com</p>
                  <p>GA-105-8378 / +233-571-461-114</p>
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-gray-800 bg-gray-100 px-4 py-2 rounded">ESTIMATE</p>
              <p className="text-xs text-gray-600 mt-1">For Disinfestation Services</p>
            </div>
          </div>
        </div>

        {/* Estimate Details */}
        <div className="grid grid-cols-3 gap-6 mb-4">
          <div>
            <h3 className="text-xs font-bold text-gray-700 mb-1 uppercase">Region/From:</h3>
            <div className="text-sm">
              <p className="font-semibold">{estimate.location || 'HEAD OFFICE'}</p>
            </div>
          </div>
          <div>
            <h3 className="text-xs font-bold text-gray-700 mb-1 uppercase">Name of Client:</h3>
            <div className="text-sm">
              <p className="font-semibold">{estimate.business_name || estimate.client_name}</p>
              {estimate.client_email && <p className="text-xs text-gray-600">{estimate.client_email}</p>}
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm space-y-0.5">
              <p className="text-xs text-gray-600">Date: <span className="font-semibold text-gray-800">{new Date(estimate.created_date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span></p>
              <p className="text-xs text-gray-600">JCR No: <span className="font-semibold text-gray-800">{estimate.jcr_number}</span></p>
            </div>
          </div>
        </div>

        {/* Service Type Section - Compact */}
        <div className="mb-3 border border-gray-400 p-2">
          <div className="flex items-center gap-6 text-xs">
            <span className="font-bold text-gray-700 uppercase">Exact Description of Job Done:</span>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 border border-gray-500 flex items-center justify-center text-[10px]">
                {(estimate as any).job_descriptions?.includes('SPRAYING') ? '✓' : ''}
              </div>
              <span>SPRAYING</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 border border-gray-500 flex items-center justify-center text-[10px]">
                {(estimate as any).job_descriptions?.includes('FOGGING') ? '✓' : ''}
              </div>
              <span>FOGGING</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 border border-gray-500 flex items-center justify-center text-[10px]">
                {(estimate as any).job_descriptions?.includes('FUMIGATION') ? '✓' : ''}
              </div>
              <span>FUMIGATION</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 border border-gray-500 flex items-center justify-center text-[10px]">
                {(estimate as any).job_descriptions?.includes('DERRATING') ? '✓' : ''}
              </div>
              <span>DERRATING</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 border border-gray-500 flex items-center justify-center text-[10px]">
                {(estimate as any).job_descriptions?.includes('TERMITE CONTROL') ? '✓' : ''}
              </div>
              <span>TERMITE CONTROL</span>
            </div>
          </div>
        </div>

        {/* Main Table - Compact */}
        <div className="mb-4">
          <table className="w-full border-collapse border border-gray-500 text-xs">
            <thead>
              <tr className="bg-gray-200">
                <th className="border border-gray-500 p-1.5 text-left font-bold uppercase">Chemical Use</th>
                <th className="border border-gray-500 p-1.5 text-left font-bold uppercase">Application Against</th>
                <th className="border border-gray-500 p-1.5 text-center font-bold uppercase">Application Rate (GHS)</th>
                <th className="border border-gray-500 p-1.5 text-center font-bold uppercase">(Area/Vol/Ton/Unit)</th>
                <th className="border border-gray-500 p-1.5 text-right font-bold uppercase">Amount (GHS)</th>
              </tr>
            </thead>
            <tbody>
              {(estimate.items || []).map((item, index) => {
                const itemName = item.name || item.chemical_name || item.chemical || item.service_name || 'N/A'
                // Handle null, undefined, empty string, or literal "null" string for unit
                const rawUnit = item.unit || item.uom || item.unit_of_measure
                const itemUnit = (rawUnit && rawUnit !== 'null' && rawUnit !== 'undefined' && rawUnit !== null) ? String(rawUnit) : 'Unit'
                const itemQuantity = parseFloat(String(item.quantity || item.qty || 0))
                const itemRate = parseFloat(String(item.rate || item.unit_price || item.unit_cost || item.price || 0))
                const itemTotal = item.total_price || item.total || item.total_cost || (itemQuantity * itemRate) || 0
                const appAgainst = (item as any).against || (item as any).application_against || ''
                
                return (
                  <tr key={item.id || index}>
                    <td className="border border-gray-500 p-1.5">{itemName}</td>
                    <td className="border border-gray-500 p-1.5">
                      {appAgainst}
                      {item.notes && <div className="text-[10px] text-gray-600 mt-0.5">{item.notes}</div>}
                    </td>
                    <td className="border border-gray-500 p-1.5 text-center font-semibold">
                      {itemRate.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="border border-gray-500 p-1.5 text-center">
                      {itemQuantity.toLocaleString()} {itemUnit}
                    </td>
                    <td className="border border-gray-500 p-1.5 text-right font-semibold">
                      {itemTotal.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                )
              })}
              {(!estimate.items || estimate.items.length === 0) && (
                <tr>
                  <td colSpan={5} className="border border-gray-500 p-3 text-center text-gray-500">
                    No items in this estimate
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Tax Breakdown - Compact */}
        <div className="mb-3">
          <div className="ml-auto" style={{ maxWidth: '400px' }}>
            <table className="w-full text-xs">
              <tbody>
                <tr className="border-b border-gray-400">
                  <td className="py-0.5 text-right pr-3 font-semibold uppercase">TOTAL:</td>
                  <td className="py-0.5 text-right w-28 font-semibold">{estimate.total_amount.toLocaleString('en-GH', { minimumFractionDigits: 2 })}</td>
                </tr>
                {estimate.discount_percentage > 0 && (
                  <tr className="text-red-600">
                    <td className="py-0.5 text-right pr-3">Less: Discount ({estimate.discount_percentage}%):</td>
                    <td className="py-0.5 text-right w-28">-{discountAmount.toLocaleString('en-GH', { minimumFractionDigits: 2 })}</td>
                  </tr>
                )}
                {estimate.commission_percentage > 0 && (
                  <tr className="text-green-600">
                    <td className="py-0.5 text-right pr-3 font-semibold uppercase">Commission ({estimate.commission_percentage}%):</td>
                    <td className="py-0.5 text-right w-28 font-semibold">+{commissionAmount.toLocaleString('en-GH', { minimumFractionDigits: 2 })}</td>
                  </tr>
                )}
                <tr className="border-b border-gray-300">
                  <td className="py-0.5 text-right pr-3 font-semibold uppercase">Sub Total:</td>
                  <td className="py-0.5 text-right font-semibold">{subTotal.toLocaleString('en-GH', { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td className="py-0.5 text-right pr-3">(A) Tax Exclusive Total:</td>
                  <td className="py-0.5 text-right">{taxExclusive.toLocaleString('en-GH', { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td className="py-0.5 text-right pr-3">(B) NHIL (2.5%):</td>
                  <td className="py-0.5 text-right">{nhil.toLocaleString('en-GH', { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td className="py-0.5 text-right pr-3">(C) GETFund (2.5%):</td>
                  <td className="py-0.5 text-right">{getfund.toLocaleString('en-GH', { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td className="py-0.5 text-right pr-3">VAT (15%):</td>
                  <td className="py-0.5 text-right">{vat.toLocaleString('en-GH', { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td className="py-0.5 text-right pr-3">Total Tax (20%):</td>
                  <td className="py-0.5 text-right font-semibold">{totalTax.toLocaleString('en-GH', { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr className="bg-gray-100 border-t-2 border-gray-800">
                  <td className="py-1 text-right pr-3 font-bold uppercase text-sm">Total Tax Inclusive:</td>
                  <td className="py-1 text-right font-bold text-sm">GHC {grandTotal.toLocaleString('en-GH', { minimumFractionDigits: 2 })}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Notes Section - Compact */}
        {estimate.notes && (
          <div className="mb-2 p-2 bg-gray-50 border border-gray-300">
            <p className="font-bold text-xs mb-0.5 uppercase">Notes:</p>
            <p className="text-xs whitespace-pre-wrap">{estimate.notes}</p>
          </div>
        )}

        {/* Disclaimer */}
        <div className="mb-2 p-2 bg-blue-50 border border-blue-300 text-xs italic">
          <p className="text-center">
            <strong>ONLY THE MD CAN PROVIDE DISCOUNT & COMMISSION TO A QUOTE</strong>
          </p>
        </div>

        {/* Footer - Signatures - Compact */}
        <div className="grid grid-cols-3 gap-4 text-xs pt-4 mb-3">
          <div className="text-left">
            <div className="border-t border-gray-500 pt-1 mt-4">
              <p className="font-bold uppercase">Prepared By:</p>
              {estimate.created_by && estimate.created_by.name ? (
                <>
                  <p className="text-[10px] text-gray-700 mt-0.5">{estimate.created_by.name}</p>
                  {estimate.created_by.role && (
                    <p className="text-[10px] text-gray-600">Team: {estimate.created_by.role}</p>
                  )}
                </>
              ) : (
                <p className="text-[10px] text-gray-600 mt-0.5">_______________</p>
              )}
            </div>
          </div>
          <div className="text-center">
            <div className="border-t border-gray-500 pt-1 mt-4">
              <p className="font-bold uppercase">Checked By:</p>
              {estimate.approved_by ? (
                <>
                  <p className="text-[10px] text-gray-700 mt-0.5">{estimate.approved_by.name}</p>
                  <p className="text-[10px] text-gray-600">{estimate.approved_by.role}</p>
                </>
              ) : (
                <p className="text-[10px] text-gray-600 mt-0.5">_______________</p>
              )}
            </div>
          </div>
          <div className="text-right">
            <div className="border-t border-gray-500 pt-1 mt-4">
              <p className="font-bold uppercase">Deputy Marketing Manager</p>
              <p className="text-[10px] text-gray-600 mt-0.5">_______________</p>
            </div>
          </div>
        </div>

        {/* Validity Period */}
        <div className="text-center text-[10px] italic text-gray-700 mt-2 mb-2 border-t border-gray-300 pt-2">
          <p><strong>VALIDITY PERIOD:</strong> THIS ESTIMATE IS VALID FOR FOURTEEN (14) DAYS FROM THE DATE OF ISSUE</p>
        </div>

        {/* Footer */}
        <div className="text-center text-[9px] text-gray-500 border-t border-gray-200 pt-1">
          <p>SN: QCCGH.O/MKT/EST/No {estimate.jcr_number}</p>
        </div>
      </div>

      {/* Additional Information - Not Printed */}
      <div className="container mx-auto px-6 pb-6 space-y-6 print:hidden">
        {/* Certificate CTA */}
        {canGenerateCertificateRole && (
          <Card ref={certificateSectionRef} className="border-primary/30">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  Service Certificate
                </CardTitle>
                <CardDescription>
                  {!estimate?.jcr_number || estimate?.status !== 'approved' 
                    ? "Assign JCR number and approve estimate to generate certificates"
                    : "Generate the proof-of-service document for this estimate once the job is scheduled."
                  }
                </CardDescription>
              </div>
              {certificate && <CertificateStatusBadge status={certificate.status} />}
            </CardHeader>
            <CardContent className="space-y-4">
              {!estimate?.jcr_number ? (
                /* JCR required warning */
                <div className="flex items-start gap-3 p-4 rounded-lg border border-yellow-200 bg-yellow-50">
                  <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-yellow-800">Certificate Not Available</p>
                    <p className="text-sm text-yellow-700 mt-1">
                      Certificates can only be generated for estimates with JCR numbers.
                    </p>
                    <ul className="text-xs text-yellow-600 mt-2 space-y-1">
                      <li>• Assign a JCR number to this estimate</li>
                    </ul>
                  </div>
                </div>
              ) : certificate ? (
                /* Certificate exists - show info and view/regenerate buttons */
                <div className="flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <p className="font-medium">Certificate Generated</p>
                      <p className="text-sm text-muted-foreground">
                        Certificate #{certificate.certificate_number || certificate.id?.slice(0, 8)} has been created.
                      </p>
                      {certificate.services_effective_from && certificate.services_effective_to && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Valid from {new Date(certificate.services_effective_from).toLocaleDateString()} 
                          {' '}to {new Date(certificate.services_effective_to).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <CertificateStatusBadge status={certificate.status} />
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="default" 
                      className="gap-2"
                      onClick={() => router.push(`/dashboard/marketing/certificates/${certificate.id}`)}
                    >
                      <Eye className="h-4 w-4" />
                      View Certificate
                    </Button>
                    <GenerateCertificateDialog
                      estimateId={estimateId}
                      estimateNumber={estimate?.jcr_number || estimate?.estimate_number}
                      clientName={estimate?.client_name}
                      clientEmail={estimate?.client_email}
                      clientContact={estimate?.client_phone}
                      clientLocation={estimate?.location}
                      houseNumber={estimate?.house_number}
                      existingCertificate={certificate}
                      mode="regenerate"
                      defaultEffectiveFrom={certificate.services_effective_from}
                      defaultEffectiveTo={certificate.services_effective_to}
                      defaultServiceAgainst={certificate.service_against || []}
                      defaultNotes={certificate.notes}
                      onCreated={(cert) => {
                        setCertificate(cert)
                        toast({
                          title: "Certificate Updated",
                          description: "Certificate has been regenerated with new details"
                        })
                      }}
                      redirectOnSuccess={false}
                      trigger={
                        <Button variant="outline" className="gap-2">
                          <Sparkles className="h-4 w-4" />
                          Regenerate
                        </Button>
                      }
                    />
                  </div>
                </div>
              ) : (
                /* No certificate - show generation dialog */
                <div className="flex flex-col gap-4">
                  <div>
                    <p className="font-medium">Generate Service Certificate</p>
                    <p className="text-sm text-muted-foreground">
                      Create a certificate for this estimate. You'll be able to set validity dates and edit client information.
                    </p>
                    {certificateError && <p className="mt-2 text-sm text-red-600">{certificateError}</p>}
                  </div>
                  <GenerateCertificateDialog
                    estimateId={estimateId}
                    estimateNumber={estimate?.jcr_number || estimate?.estimate_number}
                    clientName={estimate?.client_name}
                    clientEmail={estimate?.client_email}
                    clientContact={estimate?.client_phone}
                    clientLocation={estimate?.location}
                    houseNumber={estimate?.house_number}
                    onCreated={(cert, meta) => {
                      setCertificate(cert)
                      toast({
                        title: meta?.alreadyExists ? "Certificate loaded" : "Certificate created",
                        description: meta?.alreadyExists 
                          ? "Opening existing certificate" 
                          : "Certificate generated successfully"
                      })
                    }}
                    redirectOnSuccess={false}
                    trigger={
                      <Button className="gap-2">
                        <Sparkles className="h-4 w-4" />
                        Generate Certificate
                      </Button>
                    }
                  />
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Invoice Warning */}
        {estimate.invoice_generated && (
          <Card className="border-green-200 bg-green-50">
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2">
                <DollarSign className="h-5 w-5 text-green-600" />
                <div>
                  <p className="font-medium text-green-800">Invoice Generated</p>
                  <p className="text-sm text-green-700">
                    This estimate has been converted to invoice {estimate.invoice_id} and can no longer be edited.
                    Invoice generated on {estimate.invoice_date && new Date(estimate.invoice_date).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Request Details */}
        {estimate.request_details && (
          <Card>
            <CardHeader>
              <CardTitle>Service Request Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {estimate.request_details.property_type && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Property Type</p>
                    <p>{estimate.request_details.property_type}</p>
                  </div>
                )}
                {estimate.request_details.service_frequency && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Service Frequency</p>
                    <p>{estimate.request_details.service_frequency}</p>
                  </div>
                )}
              </div>
              
              {estimate.request_details.pest_types && estimate.request_details.pest_types.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Pest Types</p>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {estimate.request_details.pest_types.map((pest, index) => (
                      <Badge key={index} variant="secondary">{pest}</Badge>
                    ))}
                  </div>
                </div>
              )}
              
              {estimate.request_details.treatment_areas && estimate.request_details.treatment_areas.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Treatment Areas</p>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {estimate.request_details.treatment_areas.map((area, index) => (
                      <Badge key={index} variant="outline">{area}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {estimate.request_details.special_requirements && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Special Requirements</p>
                  <p className="mt-1">{estimate.request_details.special_requirements}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* JCR Line Items (Accounts Staff Only) */}
        {isAccountsStaff && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="h-5 w-5 mr-2" />
                JCR Line Items (Chemicals & Materials)
              </CardTitle>
              <CardDescription>
                Detailed breakdown of chemicals and materials used in this estimate
              </CardDescription>
            </CardHeader>
            <CardContent>
              {lineItemsLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading line items...
                </div>
              ) : lineItems.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2">Against</th>
                        <th className="text-left py-2">JCR No</th>
                        <th className="text-left py-2">Chemical/Material</th>
                        <th className="text-center py-2">Unit</th>
                        <th className="text-center py-2">Quantity</th>
                        <th className="text-right py-2">Rate</th>
                        <th className="text-right py-2">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lineItems.map((item: any, index: number) => {
                        const quantity = parseFloat(item.quantity || 0)
                        const rate = parseFloat(item.rate || item.unit_cost || 0)
                        const total = quantity * rate

                        return (
                          <tr key={index} className="border-b">
                            <td className="py-3">{item.against || item.service_name || '-'}</td>
                            <td className="py-3">
                              <Badge variant="outline">{item.jcrNo || item.jcr_number || estimate.jcr_number}</Badge>
                            </td>
                            <td className="py-3">
                              <div>
                                <p className="font-medium">{item.chemical || item.chemical_name || item.name || 'N/A'}</p>
                                {item.notes && (
                                  <p className="text-sm text-muted-foreground">{item.notes}</p>
                                )}
                              </div>
                            </td>
                            <td className="text-center py-3">{item.uom || item.unit || item.unit_of_measure || 'N/A'}</td>
                            <td className="text-center py-3">{quantity || 0}</td>
                            <td className="text-right py-3">R {rate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                            <td className="text-right py-3 font-medium">R {total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 font-bold">
                        <td colSpan={6} className="text-right py-3">Total Line Items:</td>
                        <td className="text-right py-3">
                          R {lineItems.reduce((sum, item) => {
                            const qty = parseFloat(item.quantity || 0)
                            const rate = parseFloat(item.rate || item.unit_cost || 0)
                            return sum + (qty * rate)
                          }, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No line items found for this estimate</p>
                  <p className="text-sm mt-1">Line items will be available after the SQL migration is executed</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Approval Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="h-5 w-5 mr-2" />
              Approval Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Created By</p>
              {estimate.created_by && estimate.created_by.name ? (
                <p>
                  {estimate.created_by.name}
                  {estimate.created_by.role ? ` (${estimate.created_by.role})` : ""}
                  {estimate.created_by.location ? ` - ${estimate.created_by.location}` : ""}
                </p>
              ) : (
                <p className="text-muted-foreground">Not available</p>
              )}
            </div>
            
            {estimate.approved_by && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Approved By</p>
                <p>{estimate.approved_by.name} ({estimate.approved_by.role})</p>
                <p className="text-sm text-muted-foreground">
                  Approved on {new Date(estimate.approved_by.date).toLocaleDateString()}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
