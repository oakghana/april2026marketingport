"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"

export function PestControlForm() {
  const router = useRouter()
  const { toast } = useToast()
  const { user } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serviceType, setServiceType] = useState("")
  const [priority, setPriority] = useState("")
  const [location, setLocation] = useState("")
  const [description, setDescription] = useState("")

  // Additional fields for staff users
  const [clientId, setClientId] = useState("")
  const [customClientName, setCustomClientName] = useState("")
  const [useCustomClient, setUseCustomClient] = useState(false)
  
  const [departmentId, setDepartmentId] = useState("")
  const [customDepartmentName, setCustomDepartmentName] = useState("")
  const [useCustomDepartment, setUseCustomDepartment] = useState(false)
  
  const [hodName, setHodName] = useState("")
  const [contactPerson, setContactPerson] = useState("")
  
  const [rankId, setRankId] = useState("")
  const [customRankName, setCustomRankName] = useState("")
  const [useCustomRank, setUseCustomRank] = useState(false)
  
  const [requestedDate, setRequestedDate] = useState("")

  // Service type custom input
  const [customServiceType, setCustomServiceType] = useState("")
  const [useCustomService, setUseCustomService] = useState(false)

  // Additional fields for non-staff users
  const [requesterEmail, setRequesterEmail] = useState("")
  const [facilityType, setFacilityType] = useState("")
  const [numberOfRooms, setNumberOfRooms] = useState("")
  const [customLocationName, setCustomLocationName] = useState("")
  const [gpsLatitude, setGpsLatitude] = useState("")
  const [gpsLongitude, setGpsLongitude] = useState("")
  const [assignedLocationId, setAssignedLocationId] = useState("") // Regional location to handle request

  const [serviceTypes, setServiceTypes] = useState<Array<{ id: number; service_name: string }>>([])
  const [locations, setLocations] = useState<Array<{ id: number; name: string; region: string }>>([])
  const [clients, setClients] = useState<Array<{ id: number; name: string }>>([])
  const [departments, setDepartments] = useState<Array<{ id: number; department_name: string }>>([])
  const [ranks, setRanks] = useState<Array<{ id: number; rank_name: string }>>([])
  const [loadingLookups, setLoadingLookups] = useState(true)

  // Check if user is non-staff
  const isNonStaff = user?.role_name === "non-staff"

  useEffect(() => {
    const fetchLookupData = async () => {
      try {
        console.log("[PestControlForm] Starting lookup data fetch...")
        console.log("[PestControlForm] User:", user)
        console.log("[PestControlForm] Is non-staff:", isNonStaff)
        
        const requests = [
          fetch("/api/lookup/service-types"),
          fetch("/api/lookup/locations"),
        ]

        // Add additional lookups for staff users
        if (!isNonStaff) {
          requests.push(
            fetch("/api/lookup/clients"),
            fetch("/api/lookup/departments"),
            fetch("/api/lookup/ranks")
          )
        }

        const responses = await Promise.all(requests)
        const [serviceRes, locRes, clientRes, deptRes, rankRes] = responses

        console.log("[PestControlForm] Response statuses:", {
          serviceTypes: serviceRes.status,
          locations: locRes.status,
          clients: clientRes?.status,
          departments: deptRes?.status,
          ranks: rankRes?.status
        })

        if (serviceRes.ok) {
          const services = await serviceRes.json()
          console.log("[PestControlForm] Service types data:", services)
          setServiceTypes(Array.isArray(services) ? services : [])
        }
        if (locRes.ok) {
          const locs = await locRes.json()
          console.log("[PestControlForm] Locations data:", locs)
          // Handle both formats: direct array or wrapped in {locations: data}
          setLocations(Array.isArray(locs) ? locs : Array.isArray(locs.locations) ? locs.locations : [])
        }
        if (!isNonStaff && clientRes && clientRes.ok) {
          const clientsData = await clientRes.json()
          console.log("[PestControlForm] Clients data:", clientsData)
          setClients(Array.isArray(clientsData) ? clientsData : [])
        }
        if (!isNonStaff && deptRes && deptRes.ok) {
          const deptsData = await deptRes.json()
          console.log("[PestControlForm] Departments data:", deptsData)
          setDepartments(Array.isArray(deptsData) ? deptsData : [])
        }
        if (!isNonStaff && rankRes && rankRes.ok) {
          const ranksData = await rankRes.json()
          console.log("[PestControlForm] Ranks data:", ranksData)
          setRanks(Array.isArray(ranksData) ? ranksData : [])
        }
      } catch (error) {
        console.error("[v0] Error fetching lookup data:", error)
        toast({
          title: "Warning",
          description: "Some dropdown options may not be available",
          variant: "destructive",
        })
      } finally {
        setLoadingLookups(false)
      }
    }

    fetchLookupData()
  }, [toast, isNonStaff])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!user?.id) {
      toast({
        title: "Error",
        description: "You must be logged in to submit a request",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      const requestData: any = {
        requested_by: user.id,
        service_type: useCustomService ? customServiceType : serviceType,
        description: description,
        priority: priority,
        status: "pending",
      }

      // For staff users, location_id and additional fields are required
      if (!isNonStaff) {
        requestData.location_id = Number.parseInt(location)
        
        // Use custom client name if provided, otherwise use client_id
        if (useCustomClient) {
          requestData.custom_client_name = customClientName
        } else {
          requestData.client_id = Number.parseInt(clientId)
        }
        
        // Use custom department name if provided, otherwise use department_id
        if (useCustomDepartment) {
          requestData.custom_department_name = customDepartmentName
        } else {
          requestData.department_id = Number.parseInt(departmentId)
        }
        
        requestData.hod_name = hodName
        requestData.contact_person = contactPerson
        
        // Use custom rank name if provided, otherwise use rank_id
        if (useCustomRank) {
          requestData.custom_rank_name = customRankName
        } else {
          requestData.rank_id = Number.parseInt(rankId)
        }
        
        requestData.requested_service_date = requestedDate
      } else {
        // For non-staff users, add additional fields
        requestData.is_from_non_staff = true
        requestData.requester_email = requesterEmail
        requestData.facility_type = facilityType
        requestData.number_of_rooms = numberOfRooms ? Number.parseInt(numberOfRooms) : null
        requestData.custom_location_name = customLocationName
        requestData.gps_latitude = gpsLatitude ? parseFloat(gpsLatitude) : null
        requestData.gps_longitude = gpsLongitude ? parseFloat(gpsLongitude) : null
        requestData.assigned_location_id = assignedLocationId ? Number.parseInt(assignedLocationId) : null
      }

      console.log("[v0] Submitting pest request:", requestData)

      const response = await fetch("/api/pest-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestData),
      })

      const result = await response.json()

      if (response.ok && result.success) {
        toast({
          title: "Request Submitted",
          description: "Your pest control request has been submitted successfully.",
        })
        router.push("/dashboard/pest-requests")
        router.refresh()
      } else {
        throw new Error(result.error || "Failed to submit request")
      }
    } catch (error: any) {
      console.error("[v0] Error submitting request:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to submit your request. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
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
                  <SelectItem key={loc.id} value={loc.id.toString()}>
                    {loc.name} {loc.region && `(${loc.region})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Client Selection - Only for staff users */}
        {!isNonStaff && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="client">Client *</Label>
              <button
                type="button"
                onClick={() => setUseCustomClient(!useCustomClient)}
                className="text-xs text-blue-600 hover:underline"
              >
                {useCustomClient ? "Select from list" : "Enter custom"}
              </button>
            </div>
            {useCustomClient ? (
              <Input
                id="client"
                type="text"
                placeholder="Enter client name"
                value={customClientName}
                onChange={(e) => setCustomClientName(e.target.value)}
                required
              />
            ) : (
              <Select value={clientId} onValueChange={setClientId} disabled={loadingLookups} required={!useCustomClient}>
                <SelectTrigger id="client">
                  <SelectValue placeholder={loadingLookups ? "Loading clients..." : "Select client"} />
                </SelectTrigger>
                <SelectContent>
                  {clients.length === 0 && !loadingLookups && (
                    <div className="p-2 text-sm text-muted-foreground">No clients available</div>
                  )}
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id.toString()}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <p className="text-xs text-muted-foreground">
              {useCustomClient ? "Enter a new client name" : "Select from existing clients or click 'Enter custom'"}
            </p>
          </div>
        )}

        {/* Department - Only for staff users */}
        {!isNonStaff && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="department">Department *</Label>
              <button
                type="button"
                onClick={() => setUseCustomDepartment(!useCustomDepartment)}
                className="text-xs text-blue-600 hover:underline"
              >
                {useCustomDepartment ? "Select from list" : "Enter custom"}
              </button>
            </div>
            {useCustomDepartment ? (
              <Input
                id="department"
                type="text"
                placeholder="Enter department name"
                value={customDepartmentName}
                onChange={(e) => setCustomDepartmentName(e.target.value)}
                required
              />
            ) : (
              <Select value={departmentId} onValueChange={setDepartmentId} disabled={loadingLookups} required={!useCustomDepartment}>
                <SelectTrigger id="department">
                  <SelectValue placeholder={loadingLookups ? "Loading departments..." : "Select department"} />
                </SelectTrigger>
                <SelectContent>
                  {departments.length === 0 && !loadingLookups && (
                    <div className="p-2 text-sm text-muted-foreground">No departments available</div>
                  )}
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id.toString()}>
                      {dept.department_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <p className="text-xs text-muted-foreground">
              {useCustomDepartment ? "Enter a new department name" : "Select from existing departments or click 'Enter custom'"}
            </p>
          </div>
        )}

        {/* HOD Name - Only for staff users */}
        {!isNonStaff && (
          <div className="space-y-2">
            <Label htmlFor="hod-name">Head of Department Name *</Label>
            <Input
              id="hod-name"
              type="text"
              placeholder="e.g., John Mensah"
              value={hodName}
              onChange={(e) => setHodName(e.target.value)}
              required
            />
          </div>
        )}

        {/* Contact Person - Only for staff users */}
        {!isNonStaff && (
          <div className="space-y-2">
            <Label htmlFor="contact-person">Contact Person *</Label>
            <Input
              id="contact-person"
              type="text"
              placeholder="e.g., Sarah Osei"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              required
            />
          </div>
        )}

        {/* Rank - Only for staff users */}
        {!isNonStaff && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="rank">Rank/Designation *</Label>
              <button
                type="button"
                onClick={() => setUseCustomRank(!useCustomRank)}
                className="text-xs text-blue-600 hover:underline"
              >
                {useCustomRank ? "Select from list" : "Enter custom"}
              </button>
            </div>
            {useCustomRank ? (
              <Input
                id="rank"
                type="text"
                placeholder="Enter rank/designation"
                value={customRankName}
                onChange={(e) => setCustomRankName(e.target.value)}
                required
              />
            ) : (
              <Select value={rankId} onValueChange={setRankId} disabled={loadingLookups} required={!useCustomRank}>
                <SelectTrigger id="rank">
                  <SelectValue placeholder={loadingLookups ? "Loading ranks..." : "Select rank"} />
                </SelectTrigger>
                <SelectContent>
                  {ranks.length === 0 && !loadingLookups && (
                    <div className="p-2 text-sm text-muted-foreground">No ranks available</div>
                  )}
                  {ranks.map((rank) => (
                    <SelectItem key={rank.id} value={rank.id.toString()}>
                      {rank.rank_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <p className="text-xs text-muted-foreground">
              {useCustomRank ? "Enter a new rank/designation" : "Select from existing ranks or click 'Enter custom'"}
            </p>
          </div>
        )}

        {/* Requested Service Date - Only for staff users */}
        {!isNonStaff && (
          <div className="space-y-2">
            <Label htmlFor="requested-date">Requested Service Date *</Label>
            <Input
              id="requested-date"
              type="date"
              value={requestedDate}
              onChange={(e) => setRequestedDate(e.target.value)}
              required
              min={new Date().toISOString().split('T')[0]}
            />
            <p className="text-xs text-muted-foreground">When would you like the service to be performed?</p>
          </div>
        )}

        {/* Email - Only for non-staff users */}
        {isNonStaff && (
          <div className="space-y-2">
            <Label htmlFor="email">Email Address *</Label>
            <Input
              id="email"
              type="email"
              placeholder="your.email@example.com"
              value={requesterEmail}
              onChange={(e) => setRequesterEmail(e.target.value)}
              required
            />
          </div>
        )}

        {/* Custom Location Name - Only for non-staff users */}
        {isNonStaff && (
          <div className="space-y-2">
            <Label htmlFor="custom-location">Location/Facility Name *</Label>
            <Input
              id="custom-location"
              type="text"
              placeholder="e.g., My Home, Office Building"
              value={customLocationName}
              onChange={(e) => setCustomLocationName(e.target.value)}
              required
            />
          </div>
        )}

        {/* Assigned Regional Location - Only for non-staff users */}
        {isNonStaff && (
          <div className="space-y-2">
            <Label htmlFor="assigned-location">Nearest QCC Regional Office *</Label>
            <Select value={assignedLocationId} onValueChange={setAssignedLocationId} disabled={loadingLookups} required>
              <SelectTrigger id="assigned-location">
                <SelectValue placeholder={loadingLookups ? "Loading locations..." : "Select nearest office"} />
              </SelectTrigger>
              <SelectContent>
                {locations.map((loc) => (
                  <SelectItem key={loc.id} value={loc.id.toString()}>
                    {loc.name} {loc.region && `(${loc.region})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">Select the QCC office nearest to your location</p>
          </div>
        )}

        {/* Facility Type - Only for non-staff users */}
        {isNonStaff && (
          <div className="space-y-2">
            <Label htmlFor="facility-type">Facility Type *</Label>
            <Select value={facilityType} onValueChange={setFacilityType} required>
              <SelectTrigger id="facility-type">
                <SelectValue placeholder="Select facility type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="residential">Residential</SelectItem>
                <SelectItem value="commercial">Commercial</SelectItem>
                <SelectItem value="industrial">Industrial</SelectItem>
                <SelectItem value="agricultural">Agricultural</SelectItem>
                <SelectItem value="educational">Educational</SelectItem>
                <SelectItem value="healthcare">Healthcare</SelectItem>
                <SelectItem value="hospitality">Hospitality</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Number of Rooms - Only for non-staff users */}
        {isNonStaff && (
          <div className="space-y-2">
            <Label htmlFor="rooms">Number of Rooms</Label>
            <Input
              id="rooms"
              type="number"
              min="0"
              placeholder="e.g., 5"
              value={numberOfRooms}
              onChange={(e) => setNumberOfRooms(e.target.value)}
            />
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="service-type">Service Type *</Label>
            <button
              type="button"
              onClick={() => setUseCustomService(!useCustomService)}
              className="text-xs text-blue-600 hover:underline"
            >
              {useCustomService ? "Select from list" : "Enter custom"}
            </button>
          </div>
          {useCustomService ? (
            <Input
              id="service-type"
              type="text"
              placeholder="Enter service type"
              value={customServiceType}
              onChange={(e) => setCustomServiceType(e.target.value)}
              required
            />
          ) : (
            <Select value={serviceType} onValueChange={setServiceType} disabled={loadingLookups} required={!useCustomService}>
              <SelectTrigger id="service-type">
                <SelectValue placeholder={loadingLookups ? "Loading..." : "Select service type"} />
              </SelectTrigger>
              <SelectContent>
                {serviceTypes.length === 0 && !loadingLookups && (
                  <div className="p-2 text-sm text-muted-foreground">No service types available</div>
                )}
                {serviceTypes.map((service) => (
                  <SelectItem key={service.id} value={service.service_name}>
                    {service.service_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <p className="text-xs text-muted-foreground">
            {useCustomService ? "Enter a custom service type" : "Select from existing services or click 'Enter custom'"}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="priority">Priority *</Label>
          <Select value={priority} onValueChange={setPriority} required>
            <SelectTrigger id="priority">
              <SelectValue placeholder="Select priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* GPS Coordinates - Only for non-staff users */}
      {isNonStaff && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="latitude">GPS Latitude (Optional)</Label>
            <Input
              id="latitude"
              type="number"
              step="any"
              placeholder="e.g., 5.6037"
              value={gpsLatitude}
              onChange={(e) => setGpsLatitude(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">Decimal format (e.g., 5.6037)</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="longitude">GPS Longitude (Optional)</Label>
            <Input
              id="longitude"
              type="number"
              step="any"
              placeholder="e.g., -0.1870"
              value={gpsLongitude}
              onChange={(e) => setGpsLongitude(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">Decimal format (e.g., -0.1870)</p>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="description">Pest Issue Description *</Label>
        <Textarea
          id="description"
          placeholder="Describe the pest problem, affected areas, and any specific concerns..."
          rows={6}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>

      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Submitting..." : "Submit Request"}
        </Button>
      </div>
    </form>
  )
}

export default PestControlForm
