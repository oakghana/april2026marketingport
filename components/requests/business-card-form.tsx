"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"

export function BusinessCardForm() {
  const router = useRouter()
  const { toast } = useToast()
  const { user } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [department, setDepartment] = useState("")
  const [quantity, setQuantity] = useState("")
  const [cardType, setCardType] = useState("")
  const [urgency, setUrgency] = useState("")

  // Custom input states
  const [useCustomDepartment, setUseCustomDepartment] = useState(false)
  const [customDepartmentName, setCustomDepartmentName] = useState("")
  const [useCustomQuantity, setUseCustomQuantity] = useState(false)
  const [customQuantity, setCustomQuantity] = useState("")
  const [useCustomCardType, setUseCustomCardType] = useState(false)
  const [customCardType, setCustomCardType] = useState("")
  const [useCustomUrgency, setUseCustomUrgency] = useState(false)
  const [customUrgency, setCustomUrgency] = useState("")

  const [departments, setDepartments] = useState<Array<{ id: number; department_name: string }>>([])
  const [loadingDepartments, setLoadingDepartments] = useState(true)

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const response = await fetch("/api/lookup/departments")
        if (response.ok) {
          const result = await response.json()
          console.log("[BusinessCardForm] Fetched departments:", result)
          // API returns { departments: [...] }
          const depts = result.departments || result.data || result || []
          setDepartments(Array.isArray(depts) ? depts : [])
        } else {
          console.error("[BusinessCardForm] Failed to fetch departments:", response.status)
        }
      } catch (error) {
        console.error("[v0] Error fetching departments:", error)
        toast({
          title: "Warning",
          description: "Unable to load departments",
          variant: "destructive",
        })
      } finally {
        setLoadingDepartments(false)
      }
    }

    fetchDepartments()
  }, [toast])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    
    if (!user?.id) {
      toast({
        title: "Authentication Required",
        description: "Please log in to submit a card request",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      const formData = new FormData(e.currentTarget)

      // Generate request number
      const requestNumber = `CARD-${Date.now()}`
      
      // Build the payload matching database schema
      const selectedDepartmentName = useCustomDepartment
        ? customDepartmentName.trim()
        : department.trim()

      const payload = {
        request_number: requestNumber,
        requested_by: user.id,
        card_type: useCustomCardType ? customCardType : cardType,
        purpose: (formData.get("additional-info") as string) || `Business cards for ${formData.get("employee-name")}`,
        amount: parseFloat(formData.get("estimated-cost") as string) || 0,
        status: "pending",
        employee_name: (formData.get("employee-name") as string) || "",
        job_title: (formData.get("job-title") as string) || "",
        department: selectedDepartmentName,
        quantity: useCustomQuantity ? customQuantity : quantity,
        phone: (formData.get("phone") as string) || "",
        email: (formData.get("email") as string) || "",
        urgency: useCustomUrgency ? customUrgency : urgency,
        design_notes: (formData.get("design-notes") as string) || "",
      }

      console.log("[BusinessCardForm] Submitting card request:", payload)

      // Submit to API
      const response = await fetch("/api/card-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to submit request")
      }

      const result = await response.json()
      console.log("[BusinessCardForm] Card request saved:", result)

      toast({
        title: "Request Submitted",
        description: "Your business card request has been submitted for approval.",
      })

      router.push("/dashboard/card-requests")
    } catch (error: any) {
      console.error("[BusinessCardForm] Error submitting card request:", error)
      toast({
        title: "Submission Failed",
        description: error.message || "Failed to submit card request",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="employee-name">Employee Name</Label>
          <Input id="employee-name" name="employee-name" placeholder="e.g., John Mensah" required />
        </div>

        <div className="space-y-2">
          <Label htmlFor="job-title">Job Title</Label>
          <Input id="job-title" name="job-title" placeholder="e.g., Marketing Manager" required />
        </div>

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
              placeholder="Enter custom department"
              value={customDepartmentName}
              onChange={(e) => setCustomDepartmentName(e.target.value)}
              required
            />
          ) : (
            <Select value={department} onValueChange={setDepartment} disabled={loadingDepartments} required={!useCustomDepartment}>
              <SelectTrigger id="department">
                <SelectValue placeholder={loadingDepartments ? "Loading..." : "Select department"} />
              </SelectTrigger>
              <SelectContent>
                {departments.length === 0 && !loadingDepartments && (
                  <div className="p-2 text-sm text-muted-foreground">No departments available</div>
                )}
                {departments.map((dept) => (
                  <SelectItem key={dept.id} value={dept.department_name}>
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

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="quantity">Quantity *</Label>
            <button
              type="button"
              onClick={() => setUseCustomQuantity(!useCustomQuantity)}
              className="text-xs text-blue-600 hover:underline"
            >
              {useCustomQuantity ? "Select from list" : "Enter custom"}
            </button>
          </div>
          {useCustomQuantity ? (
            <Input
              id="quantity"
              type="text"
              placeholder="Enter custom quantity"
              value={customQuantity}
              onChange={(e) => setCustomQuantity(e.target.value)}
              required
            />
          ) : (
            <Select value={quantity} onValueChange={setQuantity} required={!useCustomQuantity}>
              <SelectTrigger id="quantity">
                <SelectValue placeholder="Select quantity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="100">100 cards</SelectItem>
                <SelectItem value="250">250 cards</SelectItem>
                <SelectItem value="500">500 cards</SelectItem>
                <SelectItem value="1000">1000 cards</SelectItem>
              </SelectContent>
            </Select>
          )}
          <p className="text-xs text-muted-foreground">
            {useCustomQuantity ? "Enter a custom quantity" : "Select from standard quantities or click 'Enter custom'"}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Phone Number</Label>
          <Input id="phone" name="phone" type="tel" placeholder="+233 XX XXX XXXX" required />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email Address</Label>
          <Input id="email" name="email" type="email" placeholder="name@qcc.com" required />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="card-type">Card Type *</Label>
            <button
              type="button"
              onClick={() => setUseCustomCardType(!useCustomCardType)}
              className="text-xs text-blue-600 hover:underline"
            >
              {useCustomCardType ? "Select from list" : "Enter custom"}
            </button>
          </div>
          {useCustomCardType ? (
            <Input
              id="card-type"
              type="text"
              placeholder="Enter custom card type"
              value={customCardType}
              onChange={(e) => setCustomCardType(e.target.value)}
              required
            />
          ) : (
            <Select value={cardType} onValueChange={setCardType} required={!useCustomCardType}>
              <SelectTrigger id="card-type">
                <SelectValue placeholder="Select card type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">Standard (Matte)</SelectItem>
                <SelectItem value="glossy">Glossy Finish</SelectItem>
                <SelectItem value="premium">Premium (Textured)</SelectItem>
                <SelectItem value="embossed">Embossed</SelectItem>
              </SelectContent>
            </Select>
          )}
          <p className="text-xs text-muted-foreground">
            {useCustomCardType ? "Enter a custom card type" : "Select from available types or click 'Enter custom'"}
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="urgency">Urgency *</Label>
            <button
              type="button"
              onClick={() => setUseCustomUrgency(!useCustomUrgency)}
              className="text-xs text-blue-600 hover:underline"
            >
              {useCustomUrgency ? "Select from list" : "Enter custom"}
            </button>
          </div>
          {useCustomUrgency ? (
            <Input
              id="urgency"
              type="text"
              placeholder="Enter custom urgency"
              value={customUrgency}
              onChange={(e) => setCustomUrgency(e.target.value)}
              required
            />
          ) : (
            <Select value={urgency} onValueChange={setUrgency} required={!useCustomUrgency}>
              <SelectTrigger id="urgency">
                <SelectValue placeholder="Select urgency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">Standard (2 weeks)</SelectItem>
                <SelectItem value="rush">Rush (1 week)</SelectItem>
                <SelectItem value="urgent">Urgent (3 days)</SelectItem>
              </SelectContent>
            </Select>
          )}
          <p className="text-xs text-muted-foreground">
            {useCustomUrgency ? "Enter a custom urgency level" : "Select from available options or click 'Enter custom'"}
          </p>
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="estimated-cost">Estimated Cost (GHS)</Label>
          <Input id="estimated-cost" name="estimated-cost" type="number" placeholder="e.g., 500" required />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="additional-info">Additional Information</Label>
        <Textarea
          id="additional-info"
          name="additional-info"
          placeholder="Any additional details about the card design, special requirements, or delivery instructions..."
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="design-notes">Design Notes</Label>
        <Textarea
          id="design-notes"
          name="design-notes"
          placeholder="Specify any design preferences, logo placement, color schemes, or reference existing designs..."
          rows={3}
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
