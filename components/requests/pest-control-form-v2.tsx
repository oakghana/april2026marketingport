"use client"

import type React from "react"
import { useState, useEffect, useCallback, useRef, useReducer } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MultiServiceSelector, type ServiceSelection } from "@/components/requests/multi-service-selector"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

interface ServiceEntry {
  id: string
  service_id: string
  custom_service_name: string
  useCustomService: boolean
  quantity: number
  notes: string
}

const MAX_SERVICES = 20

const createServiceEntry = (overrides: Partial<ServiceEntry> = {}): ServiceEntry => ({
  id: crypto.randomUUID(),
  service_id: "",
  custom_service_name: "",
  useCustomService: false,
  quantity: 1,
  notes: "",
  ...overrides,
})

type ServiceAction =
  | { type: "add"; entry: ServiceEntry }
  | { type: "addMany"; entries: ServiceEntry[] }
  | { type: "remove"; id: string }
  | { type: "update"; id: string; field: keyof ServiceEntry; value: ServiceEntry[keyof ServiceEntry] }
  | { type: "clear" }

const serviceReducer = (state: ServiceEntry[], action: ServiceAction): ServiceEntry[] => {
  switch (action.type) {
    case "add":
      return [...state, action.entry]
    case "addMany":
      return action.entries.length ? [...state, ...action.entries] : state
    case "remove":
      return state.filter(service => service.id !== action.id)
    case "update":
      return state.map(service =>
        service.id === action.id ? { ...service, [action.field]: action.value } : service,
      )
    case "clear":
      return []
    default:
      return state
  }
}

const extractLookupArray = (payload: any, fallbackKey?: string) => {
  if (!payload) return []
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  if (fallbackKey && Array.isArray(payload?.[fallbackKey])) return payload[fallbackKey]
  if (Array.isArray(payload?.results)) return payload.results
  return []
}

interface PestControlFormV2Props {
  editMode?: boolean
  requestId?: string
}

export function PestControlFormV2({ editMode = false, requestId }: PestControlFormV2Props) {
  const router = useRouter()
  const { user } = useAuth()
  const { toast } = useToast()
  
  // Loading states
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loadingRequest, setLoadingRequest] = useState(editMode)
  const [loadingLookups, setLoadingLookups] = useState(true)
  const [loadingHods, setLoadingHods] = useState(false)

  // Multiple services (up to 20)
  const [services, dispatchServices] = useReducer(serviceReducer, [] as ServiceEntry[])
  
  // Form fields
  const [priority, setPriority] = useState("")
  const [location, setLocation] = useState("")
  const [description, setDescription] = useState("")

  // Lookup data
  const [serviceTypes, setServiceTypes] = useState<Array<{ id: number; service_name: string }>>([])
  const [locations, setLocations] = useState<Array<{ id: number; name: string; region?: string }>>([])
  const [clients, setClients] = useState<Array<{ id: number; name: string }>>([])
  const [departments, setDepartments] = useState<Array<{ id: number; department_name: string; name: string }>>([])
  const [ranks, setRanks] = useState<Array<{ id: number; rank_name?: string; name: string; level?: number }>>([])
  const [hods, setHods] = useState<Array<{ id: string; name: string; hod_name?: string; department_name?: string }>>([])
  const [lookupError, setLookupError] = useState<string | null>(null)

  // Additional fields for staff users
  const [clientId, setClientId] = useState("")
  const [customClientName, setCustomClientName] = useState("")
  const [useCustomClient, setUseCustomClient] = useState(false)
  
  const [departmentId, setDepartmentId] = useState("")
  const [customDepartmentName, setCustomDepartmentName] = useState("")
  const [useCustomDepartment, setUseCustomDepartment] = useState(false)
  
  const [hodId, setHodId] = useState("")
  const [hodName, setHodName] = useState("")
  const [contactPerson, setContactPerson] = useState("")
  
  const [rankId, setRankId] = useState("")
  const [customRankName, setCustomRankName] = useState("")
  const [useCustomRank, setUseCustomRank] = useState(false)
  
  const [requestedDate, setRequestedDate] = useState("")

  // Additional fields for non-staff users
  const [requesterEmail, setRequesterEmail] = useState("")
  const [facilityType, setFacilityType] = useState("")
  const [numberOfRooms, setNumberOfRooms] = useState("")
  const [customLocationName, setCustomLocationName] = useState("")
  const [gpsLatitude, setGpsLatitude] = useState("")
  const [gpsLongitude, setGpsLongitude] = useState("")
  const [assignedLocationId, setAssignedLocationId] = useState("")
  const [nearestOfficeName, setNearestOfficeName] = useState("")

  // Check if user is non-staff
  const isNonStaff = user?.role_name === "non-staff"

  // Helper function to get rank label
  const getRankLabel = (rank?: { rank_name?: string; name: string }) => {
    if (!rank) return "Rank / Designation"
    return rank.rank_name || rank.name || "Rank / Designation"
  }

  // Fetch lookup data
  const fetchLookupData = useCallback(async () => {
    if (!user) return
    
    try {
      setLoadingLookups(true)
      console.log("[PestControlFormV2] Fetching lookup data for user:", user.role_name)

      const requests = [
        fetch("/api/lookup/service-types"),
        fetch("/api/lookup/locations"),
      ]

      if (!isNonStaff) {
        requests.push(
          fetch("/api/lookup/clients"),
          fetch("/api/lookup/departments"),
          fetch("/api/lookup/ranks")
        )
      }

      const responses = await Promise.all(requests)
      const [serviceTypesRes, locationsRes, clientsRes, departmentsRes, ranksRes] = responses

      if (serviceTypesRes?.ok) {
        const data = await serviceTypesRes.json()
        const parsed = extractLookupArray(data, "service_types") as Array<{ id: number; service_name: string }>
        setServiceTypes(parsed)
        setLookupError(parsed.length === 0 ? "No pest control services are configured yet." : null)
      } else {
        setLookupError("Unable to load pest control services. Please try again.")
        setServiceTypes([])
      }

      if (locationsRes?.ok) {
        const data = await locationsRes.json()
        const parsed = extractLookupArray(data, "locations") as Array<{ id: number; name: string; region?: string }>
        setLocations(parsed)
      } else {
        setLocations([])
      }

      if (!isNonStaff) {
        if (clientsRes?.ok) {
          const data = await clientsRes.json()
          const parsed = extractLookupArray(data, "clients") as Array<{ id: number; name: string }>
          setClients(parsed)
        } else {
          setClients([])
        }

        if (departmentsRes?.ok) {
          const data = await departmentsRes.json()
          const parsed = extractLookupArray(data, "departments") as Array<{ id: number; department_name: string; name: string }>
          setDepartments(parsed)
        } else {
          setDepartments([])
        }

        if (ranksRes?.ok) {
          const data = await ranksRes.json()
          const parsed = extractLookupArray(data, "ranks") as Array<{ id: number; rank_name?: string; name: string; level?: number }>
          setRanks(parsed)
        } else {
          setRanks([])
        }
      }
    } catch (error) {
      console.error("[PestControlFormV2] Error fetching lookup data:", error)
      toast({
        title: "Error",
        description: "Failed to load form data. Please refresh the page.",
        variant: "destructive",
      })
      setLookupError("Unable to load form data. Please refresh and try again.")
    } finally {
      setLoadingLookups(false)
    }
  }, [user, isNonStaff, toast])

  const handleLookupRetry = () => {
    void fetchLookupData()
  }

  // Fetch HODs for selected department
  const fetchHods = useCallback(async (departmentId: string) => {
    if (!departmentId) {
      setHods([])
      return
    }

    try {
      setLoadingHods(true)
      const response = await fetch(`/api/lookup/hods?department=${departmentId}`)
      if (response.ok) {
        const data = await response.json()
        setHods(data.hods || data || [])
      } else {
        setHods([])
      }
    } catch (error) {
      console.error("[PestControlFormV2] Error fetching HODs:", error)
      setHods([])
      toast({
        title: "Warning",
        description: "Failed to load HODs for this department.",
        variant: "destructive",
      })
    } finally {
      setLoadingHods(false)
    }
  }, [toast])

  // Effects
  useEffect(() => {
    fetchLookupData()
  }, [fetchLookupData])

  useEffect(() => {
    if (departmentId && !useCustomDepartment) {
      fetchHods(departmentId)
    }
  }, [departmentId, useCustomDepartment, fetchHods])

  // Load existing request data in edit mode
  useEffect(() => {
    if (!editMode || !requestId) {
      setLoadingRequest(false)
      return
    }

    const loadRequest = async () => {
      try {
        const response = await fetch(`/api/pest-requests/${requestId}`)
        if (!response.ok) throw new Error("Failed to load request")
        
        const { data } = await response.json()
        
        // Populate form fields
        setPriority(data.priority || "")
        setLocation(data.location_id?.toString() || "")
        setDescription(data.description || "")
        
        if (data.services && Array.isArray(data.services)) {
          const formattedServices: ServiceEntry[] = data.services.map((service: any) => ({
            id: crypto.randomUUID(),
            service_id: service.service_id?.toString() || "",
            custom_service_name: service.custom_service_name || "",
            useCustomService: !!service.custom_service_name,
            quantity: service.quantity || 1,
            notes: service.notes || "",
          }))
          dispatchServices({ type: "clear" })
          dispatchServices({ type: "addMany", entries: formattedServices })
        }

        // Staff specific fields
        if (!isNonStaff) {
          setClientId(data.client_id?.toString() || "")
          setCustomClientName(data.custom_client_name || "")
          setUseCustomClient(!!data.custom_client_name)
          setDepartmentId(data.department_id?.toString() || "")
          setCustomDepartmentName(data.custom_department_name || "")
          setUseCustomDepartment(!!data.custom_department_name)
          setHodId(data.hod_id?.toString() || "")
          setHodName(data.hod_name || "")
          setContactPerson(data.contact_person || "")
          setRankId(data.rank_id?.toString() || "")
          setCustomRankName(data.custom_rank_name || "")
          setUseCustomRank(!!data.custom_rank_name)
          setRequestedDate(data.requested_service_date || "")
        } else {
          // Non-staff specific fields
          setRequesterEmail(data.requester_email || "")
          setFacilityType(data.facility_type || "")
          setNumberOfRooms(data.number_of_rooms?.toString() || "")
          setCustomLocationName(data.custom_location_name || "")
          setGpsLatitude(data.gps_latitude?.toString() || "")
          setGpsLongitude(data.gps_longitude?.toString() || "")
          setAssignedLocationId(data.assigned_location_id?.toString() || "")
        }
      } catch (error) {
        console.error("[PestControlFormV2] Error loading request:", error)
        toast({
          title: "Error",
          description: "Failed to load request data.",
          variant: "destructive",
        })
      } finally {
        setLoadingRequest(false)
      }
    }

    loadRequest()
  }, [editMode, requestId, isNonStaff, toast])

  // Form submission handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in to submit a request.",
        variant: "destructive",
      })
      return
    }

    const validServices = services.filter(service => 
      service.service_id || service.custom_service_name.trim()
    )

    if (validServices.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please select at least one pest control service.",
        variant: "destructive",
      })
      return
    }

    if (!description.trim()) {
      toast({
        title: "Validation Error",
        description: "Please provide a description of your pest control needs.",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)

      const requestData: any = {
        priority: priority || "medium",
        description: description.trim(),
        status: "pending",
        requested_by: user.id,
        services: validServices.map(service => ({
          service_id: service.service_id || null,
          custom_service_name: service.useCustomService ? service.custom_service_name : null,
          quantity: service.quantity,
          notes: service.notes,
        })),
      }

      if (!isNonStaff) {
        // For staff users
        requestData.location_id = location ? parseInt(location) : null
        
        if (useCustomClient) {
          requestData.custom_client_name = customClientName
        } else {
          requestData.client_id = clientId ? parseInt(clientId) : null
        }
        
        if (useCustomDepartment) {
          requestData.custom_department_name = customDepartmentName
        } else {
          requestData.department_id = departmentId ? parseInt(departmentId) : null
        }
        
        requestData.hod_id = hodId || null
        requestData.hod_name = hodName || (hodId && hods.find(h => h.id === hodId)?.name) || ""
        requestData.contact_person = contactPerson
        
        if (useCustomRank) {
          requestData.custom_rank_name = customRankName
        } else {
          requestData.rank_id = rankId ? parseInt(rankId) : null
        }
        
        requestData.requested_service_date = requestedDate || null
      } else {
        // For non-staff users (clients)
        requestData.is_from_non_staff = true
        requestData.requester_email = requesterEmail
        requestData.facility_type = facilityType
        requestData.number_of_rooms = numberOfRooms ? parseInt(numberOfRooms) : null
        requestData.custom_location_name = customLocationName
        requestData.gps_latitude = gpsLatitude ? parseFloat(gpsLatitude) : null
        requestData.gps_longitude = gpsLongitude ? parseFloat(gpsLongitude) : null
        requestData.assigned_location_id = assignedLocationId ? parseInt(assignedLocationId) : null
      }

      console.log("[PestControlFormV2] Submitting request:", requestData)

      const url = editMode ? `/api/pest-requests/${requestId}` : "/api/pest-requests"
      const method = editMode ? "PATCH" : "POST"

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestData),
      })

      const result = await response.json()

      if (response.ok && result.success) {
        toast({
          title: editMode ? "Request Updated" : "Request Submitted",
          description: editMode 
            ? `Your pest control request has been updated successfully.`
            : `Your pest control request with ${validServices.length} service(s) has been submitted successfully.`,
        })
        if (editMode) {
          router.push(`/dashboard/pest-requests/${requestId}`)
        } else {
          router.push("/dashboard/pest-requests")
        }
        router.refresh()
      } else {
        throw new Error(result.error || `Failed to ${editMode ? 'update' : 'submit'} request`)
      }
    } catch (error: any) {
      console.error("[v0] Error submitting request:", error)
      toast({
        title: "Error",
        description: error.message || `Failed to ${editMode ? 'update' : 'submit'} your request. Please try again.`,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Calculate service count for validation
  const serviceCount = services.length

  // Show loading state while request data is loading in edit mode
  if (loadingRequest) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading request details...</p>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Services Selection - New Multi-Select Dropdown */}
      <Card className="border-2 border-primary/20">
        <CardHeader className="bg-primary/5 pb-4">
          <div className="flex flex-col gap-2">
            <CardTitle className="text-xl">Select Pest Control Services *</CardTitle>
            <p className="text-sm text-muted-foreground">
              Choose services from the dropdown or add custom services (up to {MAX_SERVICES})
            </p>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {lookupError && (
            <Alert variant="destructive" className="mb-4">
              <AlertTitle>Service list unavailable</AlertTitle>
              <AlertDescription>
                {lookupError}
                <Button size="sm" variant="outline" className="mt-3" onClick={handleLookupRetry} disabled={loadingLookups}>
                  Retry loading services
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {!loadingLookups && serviceTypes.length > 0 ? (
            <MultiServiceSelector
              services={services}
              onChange={(newServices: ServiceSelection[]) => {
                dispatchServices({ type: "clear" })
                dispatchServices({ type: "addMany", entries: newServices })
              }}
              availableServices={serviceTypes.map(st => ({
                id: st.id.toString(),
                service_name: st.service_name
              }))}
              maxServices={MAX_SERVICES}
            />
          ) : !loadingLookups && serviceTypes.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground border-2 border-dashed rounded-lg">
              <p>No pest control services available. Please contact support.</p>
            </div>
          ) : (
            <div className="p-8 text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
              <p className="mt-2 text-sm text-muted-foreground">Loading services...</p>
            </div>
          )}

          {/* Help Text */}
          <div className="mt-6 p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
            <p className="text-sm text-blue-900 dark:text-blue-100">
              <span className="font-semibold">💡 Tip:</span> Use the dropdown to select services, add custom services if needed, and specify quantities and notes for each service.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Location - Only for staff users */}
        {!isNonStaff && (
          <div className="space-y-2">
            <Label htmlFor="location">Location/Site *</Label>
            <Select value={location} onValueChange={setLocation} disabled={loadingLookups} required>
              <SelectTrigger id="location">
                <SelectValue placeholder={loadingLookups ? "Loading locations..." : "Select location"} />
              </SelectTrigger>
              <SelectContent>
                {locations.map((loc) => (
                  <SelectItem key={loc.id} value={String(loc.id)}>
                    {loc.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Additional Staff Fields */}
        {!isNonStaff && (
          <>
            {/* Client Selection */}
            <div className="space-y-2">
              <Label htmlFor="client">Client/Business</Label>
              <div className="space-y-2">
                <Select
                  value={useCustomClient ? "custom" : clientId}
                  onValueChange={(val) => {
                    if (val === "custom") {
                      setUseCustomClient(true)
                      setClientId("")
                    } else {
                      setClientId(val)
                      setUseCustomClient(false)
                    }
                  }}
                  disabled={loadingLookups}
                >
                  <SelectTrigger id="client">
                    <SelectValue placeholder="Select a client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={String(client.id)}>
                        {client.name}
                      </SelectItem>
                    ))}
                    <SelectItem value="custom">➕ Add Custom Client</SelectItem>
                  </SelectContent>
                </Select>
                {useCustomClient && (
                  <Input
                    value={customClientName}
                    onChange={(e) => setCustomClientName(e.target.value)}
                    placeholder="Enter client name"
                  />
                )}
              </div>
            </div>

            {/* Department Selection */}
            <div className="space-y-2">
              <Label htmlFor="department">Department</Label>
              <div className="space-y-2">
                <Select
                  value={useCustomDepartment ? "custom" : departmentId}
                  onValueChange={(val) => {
                    if (val === "custom") {
                      setUseCustomDepartment(true)
                      setDepartmentId("")
                      setHodId("")
                      setHods([])
                    } else {
                      setDepartmentId(val)
                      setUseCustomDepartment(false)
                      setHodId("")
                      fetchHods(val)
                    }
                  }}
                  disabled={loadingLookups}
                >
                  <SelectTrigger id="department">
                    <SelectValue placeholder="Select a department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={String(dept.id)}>
                        {dept.name}
                      </SelectItem>
                    ))}
                    <SelectItem value="custom">➕ Add Custom Department</SelectItem>
                  </SelectContent>
                </Select>
                {useCustomDepartment && (
                  <Input
                    value={customDepartmentName}
                    onChange={(e) => setCustomDepartmentName(e.target.value)}
                    placeholder="Enter department name"
                  />
                )}
              </div>
            </div>

            {/* HOD Selection */}
            <div className="space-y-2">
              <Label htmlFor="hodName">Head of Department</Label>
              {!useCustomDepartment && hods.length > 0 ? (
                <Select
                  value={hodId}
                  onValueChange={(val) => {
                    setHodId(val)
                    const selected = hods.find(h => String(h.id) === val)
                    if (selected) {
                      setHodName(selected.hod_name || selected.name || "")
                    }
                  }}
                  disabled={loadingHods}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={loadingHods ? "Loading HODs..." : "Select HOD"} />
                  </SelectTrigger>
                  <SelectContent>
                    {hods.map((hod) => (
                      <SelectItem key={hod.id} value={String(hod.id)}>
                        {hod.hod_name || hod.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id="hodName"
                  value={hodName}
                  onChange={(e) => setHodName(e.target.value)}
                  placeholder="Enter HOD name"
                />
              )}
            </div>

            {/* Rank Selection */}
            <div className="space-y-2">
              <Label htmlFor="rank">{getRankLabel()}</Label>
              <div className="space-y-2">
                <Select
                  value={useCustomRank ? "custom" : rankId}
                  onValueChange={(val) => {
                    if (val === "custom") {
                      setUseCustomRank(true)
                      setRankId("")
                    } else {
                      setRankId(val)
                      setUseCustomRank(false)
                    }
                  }}
                  disabled={loadingLookups}
                >
                  <SelectTrigger id="rank">
                    <SelectValue placeholder="Select a rank" />
                  </SelectTrigger>
                  <SelectContent>
                    {ranks.map((rank) => (
                      <SelectItem key={rank.id} value={String(rank.id)}>
                        {getRankLabel(rank)}
                      </SelectItem>
                    ))}
                    <SelectItem value="custom">➕ Add Custom {getRankLabel()}</SelectItem>
                  </SelectContent>
                </Select>
                {useCustomRank && (
                  <Input
                    value={customRankName}
                    onChange={(e) => setCustomRankName(e.target.value)}
                    placeholder={`Enter ${getRankLabel().toLowerCase()}`}
                  />
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="contactPerson">Contact Person</Label>
              <Input
                id="contactPerson"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="Enter contact person name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="requestedDate">Requested Service Date</Label>
              <Input
                id="requestedDate"
                type="date"
                value={requestedDate}
                onChange={(e) => setRequestedDate(e.target.value)}
              />
            </div>
          </>
        )}

        {/* Non-staff specific fields */}
        {isNonStaff && (
          <>
            <div className="space-y-2">
              <Label htmlFor="requesterEmail">Your Email *</Label>
              <Input
                id="requesterEmail"
                type="email"
                value={requesterEmail}
                onChange={(e) => setRequesterEmail(e.target.value)}
                placeholder="your.email@example.com"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="facilityType">Facility Type *</Label>
              <Select value={facilityType} onValueChange={(value) => setFacilityType(value)} required>
                <SelectTrigger id="facilityType">
                  <SelectValue placeholder="Select facility type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="residential">Residential</SelectItem>
                  <SelectItem value="commercial">Commercial</SelectItem>
                  <SelectItem value="industrial">Industrial</SelectItem>
                  <SelectItem value="agricultural">Agricultural</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="numberOfRooms">Number of Rooms</Label>
              <Input
                id="numberOfRooms"
                type="number"
                min="0"
                value={numberOfRooms}
                onChange={(e) => setNumberOfRooms(e.target.value)}
                placeholder="Enter number of rooms"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="customLocationName">Location Name *</Label>
              <Input
                id="customLocationName"
                value={customLocationName}
                onChange={(e) => setCustomLocationName(e.target.value)}
                placeholder="e.g., My Home, Office Building"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="gpsLatitude">GPS Latitude (Optional)</Label>
              <Input
                id="gpsLatitude"
                type="number"
                step="any"
                value={gpsLatitude}
                onChange={(e) => setGpsLatitude(e.target.value)}
                placeholder="e.g., 5.6037"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="gpsLongitude">GPS Longitude (Optional)</Label>
              <Input
                id="gpsLongitude"
                type="number"
                step="any"
                value={gpsLongitude}
                onChange={(e) => setGpsLongitude(e.target.value)}
                placeholder="e.g., -0.1870"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="assignedLocationId">Assigned QCC Office</Label>
              <Select value={assignedLocationId} onValueChange={setAssignedLocationId}>
                <SelectTrigger id="assignedLocationId">
                  <SelectValue placeholder="Select nearest QCC office" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={String(loc.id)}>
                      {loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="nearestOffice">Nearest Office Name</Label>
              <Select value={nearestOfficeName} onValueChange={setNearestOfficeName}>
                <SelectTrigger id="nearestOffice">
                  <SelectValue placeholder="Select nearest office" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.name}>
                      {loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        )}
      </div>

      {/* Priority and Description */}
      <div className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="priority">Priority</Label>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger id="priority">
              <SelectValue placeholder="Select priority level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description/Additional Details *</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Provide details about the pest issue, affected areas, severity, etc..."
            rows={5}
            required
          />
        </div>
      </div>

      <div className="flex gap-4">
        <Button type="submit" disabled={isSubmitting || serviceCount === 0} className="flex-1">
          {isSubmitting ? (
            <>
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              {editMode ? "Updating..." : "Submitting..."}
            </>
          ) : (
            editMode ? "Update Request" : "Submit Request"
          )}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
