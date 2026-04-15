"use client"

import { use, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"

interface CardRequest {
  id: string
  request_number?: string
  employee_name?: string
  job_title?: string
  department?: string
  quantity?: string
  phone?: string
  email?: string
  card_type: string
  urgency?: string
  purpose: string
  design_notes?: string
  amount: number
  status: string
  marketing_task_status?: string
  marketing_task_notes?: string
  marketing_completed_at?: string
  marketing_completed_by?: string
}

const CARD_TYPE_OPTIONS = [
  { value: "standard", label: "Standard (Matte)" },
  { value: "glossy", label: "Glossy Finish" },
  { value: "premium", label: "Premium (Textured)" },
  { value: "embossed", label: "Embossed" },
]

const QUANTITY_OPTIONS = ["100", "250", "500", "1000"]
const URGENCY_OPTIONS = [
  { value: "standard", label: "Standard (2 weeks)" },
  { value: "rush", label: "Rush (1 week)" },
  { value: "urgent", label: "Urgent (3 days)" },
]

export default function EditCardRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const { toast } = useToast()
  const { user } = useAuth()
  const [request, setRequest] = useState<CardRequest | null>(null)
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [departments, setDepartments] = useState<Array<{ id: number; department_name: string }>>([])
  const [departmentsLoading, setDepartmentsLoading] = useState(true)
  const [suggestions, setSuggestions] = useState<Array<{ id: string; request_number?: string; employee_name?: string; status?: string }>>([])
  const [marketingStatus, setMarketingStatus] = useState<string>("pending")
  const [marketingNotes, setMarketingNotes] = useState<string>("")
  const [formValues, setFormValues] = useState({
    employee_name: "",
    job_title: "",
    department: "",
    quantity: "",
    phone: "",
    email: "",
    card_type: "",
    urgency: "standard",
    purpose: "",
    design_notes: "",
    amount: "0",
  })
  const [useCustomDepartment, setUseCustomDepartment] = useState(false)
  const [useCustomQuantity, setUseCustomQuantity] = useState(false)
  const [useCustomCardType, setUseCustomCardType] = useState(false)
  const [useCustomUrgency, setUseCustomUrgency] = useState(false)

  const normalizeRole = (role?: string | null) => role?.toLowerCase().replace(/[^a-z0-9]+/g, "-") || ""
  const marketingRoles = new Set([
    "marketing-head",
    "marketing-head-office",
    "marketing-staff",
    "marketing-staff-ho",
    "marketing-regional",
    "regional-marketing",
  ])
  const normalizedRole = normalizeRole(user?.role_name)
  const isMarketingEditor = marketingRoles.has(normalizedRole)

  useEffect(() => {
    fetchRequest()
    fetchDepartments()
  }, [resolvedParams.id])

  useEffect(() => {
    if (!request?.department) return
    const knownDepartments = departments.map((dept) => dept.department_name)
    setUseCustomDepartment(knownDepartments.length > 0 && !knownDepartments.includes(request.department))
  }, [departments, request])

  const fetchRequest = async () => {
    try {
      console.log("[Edit Page] Fetching card request:", resolvedParams.id)
      const response = await fetch(`/api/card-requests/${resolvedParams.id}`)
      console.log("[Edit Page] Response status:", response.status, response.statusText)
      
      if (response.ok) {
        const data = await response.json()
        console.log("[Edit Page] Response data:", data)
        const cardRequest = data.data || data
        console.log("[Edit Page] Setting request:", cardRequest)
        setRequest(cardRequest)
        setMarketingStatus(cardRequest.marketing_task_status || "pending")
        setMarketingNotes(cardRequest.marketing_task_notes || "")
        setFormValues({
          employee_name: cardRequest.employee_name || "",
          job_title: cardRequest.job_title || "",
          department: cardRequest.department || "",
          quantity: String(cardRequest.quantity || ""),
          phone: cardRequest.phone || "",
          email: cardRequest.email || "",
          card_type: cardRequest.card_type || "",
          urgency: cardRequest.urgency || "standard",
          purpose: cardRequest.purpose || "",
          design_notes: cardRequest.design_notes || "",
          amount: String(cardRequest.amount ?? 0),
        })
        setUseCustomQuantity(Boolean(cardRequest.quantity) && !QUANTITY_OPTIONS.includes(String(cardRequest.quantity)))
        setUseCustomCardType(Boolean(cardRequest.card_type) && !CARD_TYPE_OPTIONS.some((option) => option.value === cardRequest.card_type))
        setUseCustomUrgency(Boolean(cardRequest.urgency) && !URGENCY_OPTIONS.some((option) => option.value === cardRequest.urgency))
      } else {
        const errorData = await response.json().catch(() => ({}))
        let errorMessage = errorData.error || "Failed to load card request"
        if (response.status === 404) {
          errorMessage = "Card request not found. It may have been deleted."
        } else if (response.status === 403) {
          errorMessage = "You don't have permission to edit this request."
        } else if (response.status === 401) {
          errorMessage = "Please log in to continue."
        }
        
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        })
        setRequest(null)
        fetchSuggestions()
      }
    } catch (error) {
      console.error("[Edit Page] Error fetching request:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred while loading the request.",
        variant: "destructive",
      })
      setRequest(null)
    } finally {
      setLoading(false)
    }
  }

  const fetchDepartments = async () => {
    try {
      setDepartmentsLoading(true)
      const response = await fetch("/api/departments")
      if (response.ok) {
        const data = await response.json()
        // Handle both array response and object with data property
        const deptArray = Array.isArray(data) ? data : (data.data || data.departments || [])
        console.log("[Edit Page] Departments loaded:", deptArray)
        setDepartments(Array.isArray(deptArray) ? deptArray : [])
      } else {
        console.error("[Edit Page] Failed to fetch departments, status:", response.status)
        setDepartments([])
      }
    } catch (error) {
      console.error("[Edit Page] Error fetching departments:", error)
      setDepartments([]) // Set empty array on error to prevent map error
    } finally {
      setDepartmentsLoading(false)
    }
  }

  const fetchSuggestions = async () => {
    try {
      const response = await fetch("/api/card-requests?limit=5")
      if (response.ok) {
        const data = await response.json()
        setSuggestions(data.data || data)
      }
    } catch (error) {
      console.error("[Edit Page] Error fetching suggestions:", error)
    }
  }

  const updateFormValue = (field: keyof typeof formValues, value: string) => {
    setFormValues((current) => ({ ...current, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const payload: any = {
        employee_name: formValues.employee_name.trim(),
        job_title: formValues.job_title.trim(),
        department: formValues.department.trim(),
        quantity: formValues.quantity.trim(),
        phone: formValues.phone.trim(),
        email: formValues.email.trim(),
        card_type: formValues.card_type.trim(),
        urgency: formValues.urgency.trim(),
        purpose: formValues.purpose.trim(),
        design_notes: formValues.design_notes.trim(),
        amount: parseFloat(formValues.amount) || 0,
      }

      if (isMarketingEditor) {
        payload.marketing_task_status = marketingStatus
        payload.marketing_task_notes = marketingNotes
        if (marketingStatus === "completed") {
          payload.marketing_completed_at = new Date().toISOString()
          payload.marketing_completed_by = user?.id
        }
      }

      const response = await fetch(`/api/card-requests/${resolvedParams.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: isMarketingEditor 
            ? "Marketing task status updated successfully" 
            : "Card request updated successfully",
        })
        router.push(`/dashboard/card-requests/${resolvedParams.id}`)
        router.refresh()
      } else {
        const errorData = await response.json()
        toast({
          title: "Error",
          description: errorData.error || "Failed to update request",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("[Edit Page] Error updating request:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading request...</p>
        </div>
      </div>
    )
  }

  if (!request) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <h2 className="text-xl font-semibold mb-2">Request not found</h2>
              <p className="text-muted-foreground mb-3">
                The saved card request could not be loaded. Choose one from the recent list below.
              </p>
              {suggestions.length > 0 && (
                <div className="text-left border rounded-md p-3 mb-4">
                  <p className="font-medium mb-2">Recent requests:</p>
                  <ul className="space-y-1">
                    {suggestions.map((s) => (
                      <li key={s.id} className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm">{s.employee_name || "(no name)"}</div>
                          <div className="text-xs text-muted-foreground">
                            {s.request_number ? `#${s.request_number}` : s.id}
                            {s.status ? ` · ${s.status}` : ""}
                          </div>
                        </div>
                        <Link href={`/dashboard/card-requests/${s.id}/edit`} className="text-primary text-sm underline">
                          Edit
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <Link href="/dashboard/card-requests">
                <Button>
                  Back to Card Requests
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/dashboard/card-requests/${resolvedParams.id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Edit Business Card Request</h1>
          <p className="text-muted-foreground mt-1">
            {isMarketingEditor
              ? "Client-submitted fields are locked. Update only the marketing task status."
              : "Update the business card request details"}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Business Card Details</CardTitle>
            <CardDescription>Modify the fields below. Fields marked with * are required.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <fieldset disabled={isMarketingEditor} className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="employee-name">Employee Name *</Label>
                <Input
                  id="employee-name"
                  name="employee-name"
                  value={formValues.employee_name}
                  onChange={(e) => updateFormValue("employee_name", e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="job-title">Job Title *</Label>
                <Input
                  id="job-title"
                  name="job-title"
                  value={formValues.job_title}
                  onChange={(e) => updateFormValue("job_title", e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="department">Department *</Label>
                  <button type="button" onClick={() => setUseCustomDepartment((value) => !value)} className="text-xs text-blue-600 hover:underline">
                    {useCustomDepartment ? "Select from list" : "Enter custom"}
                  </button>
                </div>
                {useCustomDepartment ? (
                  <Input
                    id="department"
                    value={formValues.department}
                    onChange={(e) => updateFormValue("department", e.target.value)}
                    placeholder="Enter department"
                    required
                  />
                ) : (
                  <Select value={formValues.department} onValueChange={(value) => updateFormValue("department", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departmentsLoading ? (
                        <SelectItem value="loading" disabled>Loading departments...</SelectItem>
                      ) : departments.length > 0 ? (
                        departments.map((dept) => (
                          <SelectItem key={dept.id} value={dept.department_name}>
                            {dept.department_name}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="none" disabled>No departments available</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="quantity">Quantity *</Label>
                  <button type="button" onClick={() => setUseCustomQuantity((value) => !value)} className="text-xs text-blue-600 hover:underline">
                    {useCustomQuantity ? "Select from list" : "Enter custom"}
                  </button>
                </div>
                {useCustomQuantity ? (
                  <Input
                    id="quantity"
                    value={formValues.quantity}
                    onChange={(e) => updateFormValue("quantity", e.target.value)}
                    placeholder="Enter quantity"
                    required
                  />
                ) : (
                  <Select value={formValues.quantity} onValueChange={(value) => updateFormValue("quantity", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select quantity" />
                    </SelectTrigger>
                    <SelectContent>
                      {QUANTITY_OPTIONS.map((value) => (
                        <SelectItem key={value} value={value}>{value} cards</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formValues.phone}
                  onChange={(e) => updateFormValue("phone", e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formValues.email}
                  onChange={(e) => updateFormValue("email", e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="card-type">Card Type *</Label>
                  <button type="button" onClick={() => setUseCustomCardType((value) => !value)} className="text-xs text-blue-600 hover:underline">
                    {useCustomCardType ? "Select from list" : "Enter custom"}
                  </button>
                </div>
                {useCustomCardType ? (
                  <Input
                    id="card-type"
                    value={formValues.card_type}
                    onChange={(e) => updateFormValue("card_type", e.target.value)}
                    placeholder="Enter card type"
                    required
                  />
                ) : (
                  <Select value={formValues.card_type} onValueChange={(value) => updateFormValue("card_type", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select card type" />
                    </SelectTrigger>
                    <SelectContent>
                      {CARD_TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="urgency">Urgency *</Label>
                  <button type="button" onClick={() => setUseCustomUrgency((value) => !value)} className="text-xs text-blue-600 hover:underline">
                    {useCustomUrgency ? "Select from list" : "Enter custom"}
                  </button>
                </div>
                {useCustomUrgency ? (
                  <Input
                    id="urgency"
                    value={formValues.urgency}
                    onChange={(e) => updateFormValue("urgency", e.target.value)}
                    placeholder="Enter urgency"
                    required
                  />
                ) : (
                  <Select value={formValues.urgency} onValueChange={(value) => updateFormValue("urgency", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select urgency" />
                    </SelectTrigger>
                    <SelectContent>
                      {URGENCY_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="estimated-cost">Estimated Cost (GHS)</Label>
                <Input
                  id="estimated-cost"
                  name="estimated-cost"
                  type="number"
                  step="0.01"
                  value={formValues.amount}
                  onChange={(e) => updateFormValue("amount", e.target.value)}
                />
              </div>
            </fieldset>

            {isMarketingEditor && (
              <div className="rounded-md border border-dashed border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                Client-submitted fields are read-only for marketing. Use the task status section below to
                record whether work is pending or completed.
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="purpose">Purpose</Label>
              <Textarea
                id="purpose"
                name="purpose"
                rows={3}
                value={formValues.purpose}
                onChange={(e) => updateFormValue("purpose", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="design-notes">Design Notes/Special Requirements</Label>
              <Textarea
                id="design-notes"
                name="design-notes"
                rows={3}
                value={formValues.design_notes}
                onChange={(e) => updateFormValue("design_notes", e.target.value)}
                placeholder="Any special design requirements or notes..."
              />
            </div>
          </CardContent>
        </Card>

        {isMarketingEditor && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Marketing Task Status</CardTitle>
              <CardDescription>Confirm whether this card request task is pending or completed.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="marketing-task-status">Task Status</Label>
                  <Select value={marketingStatus} onValueChange={setMarketingStatus}>
                    <SelectTrigger id="marketing-task-status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="marketing-task-notes">Notes (optional)</Label>
                  <Textarea
                    id="marketing-task-notes"
                    value={marketingNotes}
                    onChange={(event) => setMarketingNotes(event.target.value)}
                    placeholder="Add a short update for head office..."
                    rows={3}
                  />
                </div>
              </div>
              {request.marketing_completed_at && (
                <p className="text-xs text-muted-foreground">
                  Last marked completed on {new Date(request.marketing_completed_at).toLocaleString()}
                </p>
              )}
            </CardContent>
          </Card>
        )}

        <div className="flex gap-4 justify-end pt-6">
          <Link href={`/dashboard/card-requests/${resolvedParams.id}`}>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? isMarketingEditor
                ? "Saving..."
                : "Updating..."
              : isMarketingEditor
                ? "Save Task Status"
                : "Update Request"}
          </Button>
        </div>
      </form>
    </div>
  )
}
