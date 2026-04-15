"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"
import {
  ArrowLeft,
  Edit,
  MapPin,
  Calendar,
  User,
  FileText,
  AlertCircle,
  CheckCircle2,
  Lock,
  Unlock,
  Printer,
  Download,
  Trash2,
  UserPlus,
  Plus,
  X,
  Building2,
} from "lucide-react"

interface ServiceType {
  id: number
  service_name: string
  description: string
}

interface Location {
  id: string
  name: string
}

interface NonStaffPestRequestFormProps {
  editMode?: boolean
  requestId?: string
}

const extractLookupArray = (payload: any, fallbackKey?: string) => {
  if (!payload) return []
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  if (fallbackKey && Array.isArray(payload?.[fallbackKey])) return payload[fallbackKey]
  if (Array.isArray(payload?.results)) return payload.results
  return []
}

export function NonStaffPestRequestForm({ editMode = false, requestId }: NonStaffPestRequestFormProps) {
  const router = useRouter()
  const { user } = useAuth()
  const { toast } = useToast()
  
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [loadingRequest, setLoadingRequest] = useState(editMode)
  
  // Form state
  const [fullName, setFullName] = useState("")
  const [facilitiesToTreat, setFacilitiesToTreat] = useState("")
  const [residenceType, setResidenceType] = useState("")
  const [location, setLocation] = useState("")
  const [contactPhone, setContactPhone] = useState("")
  const [requestedDate, setRequestedDate] = useState("")
  const [additionalNotes, setAdditionalNotes] = useState("")
  
  // Services state
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedServices, setSelectedServices] = useState<string[]>([])
  
  // Custom services state
  interface CustomService {
    id: string
    service_name: string
    description: string
    quantity: number
  }
  const [customServices, setCustomServices] = useState<CustomService[]>([])
  const [showCustomServiceDialog, setShowCustomServiceDialog] = useState(false)
  const [customServiceName, setCustomServiceName] = useState("")
  const [customServiceDescription, setCustomServiceDescription] = useState("")
  const [customServiceQuantity, setCustomServiceQuantity] = useState(1)
  
  const fetchLookupData = useCallback(async () => {
    try {
      setLoading(true)
      
      const [servicesRes, locationsRes] = await Promise.all([
        fetch("/api/lookup/service-types"),
        fetch("/api/lookup/locations/active") // Only active locations for clients
      ])
      
      if (servicesRes.ok) {
        const servicesData = await servicesRes.json()
        const parsedServices = extractLookupArray(servicesData, "service_types") as ServiceType[]
        setServiceTypes(parsedServices)
      } else {
        setServiceTypes([])
      }
      
      if (locationsRes.ok) {
        const locationsData = await locationsRes.json()
        const parsedLocations = extractLookupArray(locationsData, "locations") as Location[]
        setLocations(parsedLocations)
      } else {
        setLocations([])
      }
    } catch (error) {
      console.error("Error fetching lookup data:", error)
      toast({
        title: "Error",
        description: "Failed to load form data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }, []) // toast is stable and doesn't need to be in dependencies
  
  useEffect(() => {
    fetchLookupData()
  }, [fetchLookupData])
  
  useEffect(() => {
    // Pre-fill user data if available (only in create mode)
    if (user && !editMode) {
      setFullName(user.full_name || "")
      setContactPhone(user.phone || "")
    }
  }, [user, editMode])

  // Load existing request data in edit mode
  useEffect(() => {
    if (!editMode || !requestId || !user) return

    const loadRequestData = async () => {
      try {
        setLoadingRequest(true)
        const response = await fetch(`/api/pest-requests/${requestId}`)
        const result = await response.json()

        if (!result.success) {
          throw new Error(result.error || "Failed to load request")
        }

        const request = result.data

        // Check permissions
        if (request.requested_by !== user.id && !["marketing", "Marketing Head", "Regional HOD"].includes(user.role_name)) {
          toast({
            title: "Access Denied",
            description: "You can only edit your own requests",
            variant: "destructive",
          })
          router.push("/dashboard/pest-requests")
          return
        }

        // Check if editable
        if (!["pending", "hod-approved"].includes(request.status?.toLowerCase())) {
          toast({
            title: "Cannot Edit",
            description: "Only pending requests can be edited",
            variant: "destructive",
          })
          router.push(`/dashboard/pest-requests/${requestId}`)
          return
        }

        // Populate form fields
        setFullName(request.custom_client_name || request.requested_by_user?.full_name || "")
        setFacilitiesToTreat(request.facility_type || "")
        setResidenceType(request.residence_type || "")
        setLocation(request.location_id?.toString() || "")
        setContactPhone(request.requested_by_user?.phone || "")
        setRequestedDate(request.requested_service_date || "")
        setAdditionalNotes(request.description || "")

        // Load selected services
        if (request.services && Array.isArray(request.services)) {
          const serviceIds = request.services
            .map((service: any) => service.service_id ?? service.service_type_id)
            .filter(Boolean)
            .map((value: any) => value.toString())
          setSelectedServices(serviceIds)
        }

      } catch (error) {
        console.error("Error loading request:", error)
        toast({
          title: "Error",
          description: "Failed to load request details",
          variant: "destructive",
        })
        router.push("/dashboard/pest-requests")
      } finally {
        setLoadingRequest(false)
      }
    }

    loadRequestData()
  }, [editMode, requestId, user, router, toast])
  
  const handleServiceToggle = (serviceId: number | string) => {
    const normalized = String(serviceId)
    setSelectedServices(prev => 
      prev.includes(normalized) 
        ? prev.filter(id => id !== normalized)
        : [...prev, normalized]
    )
  }
  
  const handleAddCustomService = () => {
    if (!customServiceName.trim()) {
      toast({
        title: "Service Name Required",
        description: "Please enter a name for the custom service",
        variant: "destructive",
      })
      return
    }
    
    const newService: CustomService = {
      id: `custom-${Date.now()}`,
      service_name: customServiceName,
      description: customServiceDescription,
      quantity: 1, // Default quantity, will be set by marketing during estimate
    }
    
    setCustomServices(prev => [...prev, newService])
    setCustomServiceName("")
    setCustomServiceDescription("")
    setShowCustomServiceDialog(false)
    
    toast({
      title: "Custom Service Added",
      description: `${customServiceName} has been added to your request`,
    })
  }
  
  const handleRemoveCustomService = (serviceId: string) => {
    setCustomServices(prev => prev.filter(s => s.id !== serviceId))
  }
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!user) {
      toast({
        title: "Error",
        description: "Please login to submit a request",
        variant: "destructive",
      })
      return
    }
    
    if (selectedServices.length === 0 && customServices.length === 0) {
      toast({
        title: "Error", 
        description: "Please select at least one service type or add a custom service",
        variant: "destructive",
      })
      return
    }
    
    if (!fullName || !facilitiesToTreat || !residenceType || !location || !requestedDate) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }
    
    try {
      setSubmitting(true)
      
      const requestData = {
        requested_by: user.id,
        description: `Pest control request for: ${facilitiesToTreat}${additionalNotes ? `. Additional notes: ${additionalNotes}` : ""}`,
        priority: "medium",
        status: "pending",
        location_id: location,
        custom_client_name: fullName,
        custom_department_name: "CLIENT",
        hod_name: "CLIENT",
        contact_person: fullName,
        custom_rank_name: "CLIENT",
        requested_service_date: requestedDate,
        custom_client_phone: contactPhone,
        residence_type: residenceType, // Add residence type
        is_from_non_staff: true, // Mark as non-staff/client request
        facility_type: facilitiesToTreat, // Add facility type
        services: [
          // Predefined services
          ...selectedServices.map(serviceId => ({
            service_id: serviceId.toString(),
            custom_service_name: null,
            quantity: 1,
            notes: ""
          })),
          // Custom services
          ...customServices.map(custom => ({
            service_id: null,
            custom_service_name: custom.service_name,
            quantity: custom.quantity,
            notes: custom.description || ""
          }))
        ]
      }
      
      console.log(`[NonStaff] ${editMode ? 'Updating' : 'Creating'} pest request:`, requestData)
      
      const url = editMode ? `/api/pest-requests/${requestId}` : "/api/pest-requests"
      const method = editMode ? "PATCH" : "POST"
      
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestData),
      })
      
      const result = await response.json()
      
      if (result.success) {
        toast({
          title: editMode ? "Request Updated" : "Request Submitted",
          description: editMode 
            ? "Your pest control request has been updated successfully"
            : `Your pest control request has been submitted successfully. Request ID: ${result.data.id}`,
        })
        
        if (editMode) {
          router.push(`/dashboard/pest-requests/${requestId}`)
        } else {
          router.push("/dashboard/pest-requests")
        }
      } else {
        throw new Error(result.error || `Failed to ${editMode ? 'update' : 'submit'} request`)
      }
    } catch (error: any) {
      console.error("Error submitting request:", error)
      toast({
        title: "Submission Failed",
        description: error.message || `Failed to ${editMode ? 'update' : 'submit'} request. Please try again.`,
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }
  
  if (loading || loadingRequest) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">{loadingRequest ? "Loading request data..." : "Loading form..."}</p>
        </div>
      </div>
    )
  }
  
  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <Card className="border-2 border-green-600 bg-gradient-to-r from-green-50 to-emerald-50">
        <CardHeader className="text-center pb-4">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="p-3 rounded-full bg-green-600 text-white">
              <Building2 className="h-8 w-8" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-green-800">
            QUALITY CONTROL COMPANY LIMITED
          </CardTitle>
          <p className="text-green-700 font-medium">HEAD OFFICE - ACCRA</p>
          <p className="text-lg font-semibold text-gray-700 mt-2 bg-white px-4 py-2 rounded-lg">
            APPLICATION FOR PEST CONTROL SERVICES (NON-STAFF)
          </p>
        </CardHeader>
      </Card>
      
      {/* Main Form */}
      <Card>
        <CardContent className="p-6 space-y-6">
          {/* Personal Information */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="fullName" className="text-base font-semibold">
                1. Full Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="text-base"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="contactPhone" className="text-base font-semibold">
                Telephone Number
              </Label>
              <Input
                id="contactPhone"
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="text-base"
              />
            </div>
          </div>
          
          {/* Facilities Information */}
          <div className="space-y-2">
            <Label htmlFor="facilities" className="text-base font-semibold">
              2. Facilities To Be Treated <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="facilities"
              value={facilitiesToTreat}
              onChange={(e) => setFacilitiesToTreat(e.target.value)}
              placeholder="Describe the facilities/areas that require pest control treatment"
              className="text-base min-h-[80px]"
              required
            />
          </div>
          
          {/* Residence Type */}
          <div className="space-y-2">
            <Label htmlFor="residenceType" className="text-base font-semibold">
              3. Type of Residence/Property <span className="text-red-500">*</span>
            </Label>
            <Select value={residenceType} onValueChange={setResidenceType} required>
              <SelectTrigger className="text-base">
                <SelectValue placeholder="Select property type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="residential">Residential Home</SelectItem>
                <SelectItem value="apartment">Apartment/Flat</SelectItem>
                <SelectItem value="office">Office Building</SelectItem>
                <SelectItem value="commercial">Commercial Property</SelectItem>
                <SelectItem value="industrial">Industrial Facility</SelectItem>
                <SelectItem value="warehouse">Warehouse</SelectItem>
                <SelectItem value="hotel">Hotel/Hospitality</SelectItem>
                <SelectItem value="restaurant">Restaurant/Food Service</SelectItem>
                <SelectItem value="school">School/Educational</SelectItem>
                <SelectItem value="hospital">Hospital/Healthcare</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          {/* Location */}
          <div className="space-y-2">
            <Label htmlFor="location" className="text-base font-semibold">
              4. Location <span className="text-red-500">*</span>
            </Label>
            <Select value={location} onValueChange={setLocation} required>
              <SelectTrigger className="text-base">
                <SelectValue placeholder="Select location" />
              </SelectTrigger>
              <SelectContent>
                {locations.map((loc) => (
                  <SelectItem key={loc.id} value={loc.id}>
                    {loc.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {/* Service Types */}
          <div className="space-y-4">
            <Label className="text-base font-semibold">
              5. TYPE OF SERVICE REQUIRED <span className="text-red-500">*</span>
            </Label>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {serviceTypes.map((service) => (
                <div key={service.id} className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                  <Checkbox
                    id={`service-${service.id}`}
                    checked={selectedServices.includes(String(service.id))}
                    onCheckedChange={() => handleServiceToggle(service.id)}
                  />
                  <div className="flex-1">
                    <label
                      htmlFor={`service-${service.id}`}
                      className="text-sm font-medium cursor-pointer"
                    >
                      {service.service_name}
                    </label>
                    {service.description && (
                      <p className="text-xs text-gray-600 mt-1">{service.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
            
            {/* Custom Services Section */}
            <div className="border-t pt-4 mt-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-muted-foreground">
                  Can't find the service you need? Add a custom service below.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCustomServiceDialog(true)}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Custom Service
                </Button>
              </div>
              
              {/* Display added custom services */}
              {customServices.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Custom Services Added:</p>
                  {customServices.map((service) => (
                    <div
                      key={service.id}
                      className="flex items-start justify-between p-3 border rounded-lg bg-blue-50"
                    >
                      <div className="flex-1">
                        <p className="text-sm font-medium">{service.service_name}</p>
                        {service.description && (
                          <p className="text-xs text-gray-600 mt-1">{service.description}</p>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveCustomService(service.id)}
                      >
                        <X className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          {/* Date */}
          <div className="space-y-2">
            <Label htmlFor="requestedDate" className="text-base font-semibold flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              6. Date and Time Service Required <span className="text-red-500">*</span>
            </Label>
            <Input
              id="requestedDate"
              type="date"
              value={requestedDate}
              onChange={(e) => setRequestedDate(e.target.value)}
              className="text-base"
              min={new Date().toISOString().split('T')[0]}
              required
            />
          </div>
          
          {/* Additional Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes" className="text-base font-semibold">
              Additional Notes/Special Requirements
            </Label>
            <Textarea
              id="notes"
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder="Any additional information or special requirements"
              className="text-base min-h-[60px]"
            />
          </div>
        </CardContent>
      </Card>
      
      {/* Office Use Section */}
      <Card className="bg-gray-50">
        <CardHeader>
          <CardTitle className="text-lg text-gray-700">OFFICE USE</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 text-sm text-gray-600">
            <div>
              <p><strong>RECOMMENDED BY:</strong> ________________</p>
              <p className="mt-2"><em>(Marketing Manager/CCDept/ACCRA)</em></p>
            </div>
            <div>
              <p><strong>DATE:</strong> ________________</p>
            </div>
            <div>
              <p><strong>5. Approved BY:</strong> ________________</p>
              <p className="mt-2"><em>(MD/MD360/HOD/CM)</em></p>
            </div>
            <div>
              <p><strong>DATE:</strong> ________________</p>
            </div>
            <div>
              <p><strong>ACTION TAKEN BY:</strong> ________________</p>
              <p className="mt-2"><em>(QUALITY CONTROL OFFICER)</em></p>
            </div>
            <div>
              <p><strong>DATE:</strong> ________________</p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Submit Section */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="text-sm text-gray-600">
              <p className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                By submitting this form, you acknowledge that all information provided is accurate.
              </p>
            </div>
            
            <Button
              type="submit"
              disabled={submitting}
              className="min-w-[120px] bg-green-600 hover:bg-green-700"
            >
              {submitting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                  {editMode ? "Updating..." : "Submitting..."}
                </>
              ) : (
                <>
                  <FileText className="mr-2 h-4 w-4" />
                  {editMode ? "Update Request" : "Submit Request"}
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Custom Service Dialog */}
      <Dialog open={showCustomServiceDialog} onOpenChange={setShowCustomServiceDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Custom Service</DialogTitle>
            <DialogDescription>
              Describe the pest control service you need if it's not listed in the standard services.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="custom-service-name">
                Service Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="custom-service-name"
                placeholder="e.g., Snake Removal, Bed Bug Treatment"
                value={customServiceName}
                onChange={(e) => setCustomServiceName(e.target.value)}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="custom-service-description">Description</Label>
              <Textarea
                id="custom-service-description"
                placeholder="Provide details about the service you need..."
                value={customServiceDescription}
                onChange={(e) => setCustomServiceDescription(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCustomServiceDialog(false)
                setCustomServiceName("")
                setCustomServiceDescription("")
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleAddCustomService}>Add Service</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  )
}
