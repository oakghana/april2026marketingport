"use client"

import type React from "react"
import { useState, useEffect, useCallback, memo } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Mail, AlertCircle, Loader2, MapPin, Building2, Phone, User } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface RegistrationWizardProps {
  onSuccess: () => void
  onCancel: () => void
}

interface FormData {
  email: string
  fullName: string
  telephone: string
  userType: "staff" | "non-staff"
  locationId: string
  departmentId: string
}

interface Location {
  id: number
  name: string
  region?: string
}

interface Department {
  id: number
  name: string
  description?: string
}

const FormField = memo(
  ({
    id,
    label,
    icon: Icon,
    children,
    hint,
  }: {
    id: string
    label: string
    icon?: any
    children: React.ReactNode
    hint?: string
  }) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {Icon ? (
        <div className="relative">
          <Icon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          {children}
        </div>
      ) : (
        children
      )}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  ),
)
FormField.displayName = "FormField"

function RegistrationWizard({ onSuccess, onCancel }: RegistrationWizardProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const { toast } = useToast()

  // Form data
  const [formData, setFormData] = useState<FormData>({
    email: "",
    fullName: "",
    telephone: "",
    userType: "staff",
    locationId: "",
    departmentId: "",
  })

  // Load locations and departments
  useEffect(() => {
    const loadData = async () => {
      setLoadingData(true)
      try {
        const [locationsRes, departmentsRes] = await Promise.all([
          fetch("/api/lookup/locations"),
          fetch("/api/lookup/departments?activeOnly=true"),
        ])

        const locationsData = await locationsRes.json()
        const departmentsData = await departmentsRes.json()

        setLocations(locationsData.locations || [])
        setDepartments(departmentsData.departments || [])
      } catch (error) {
        console.error("Error loading lookup data:", error)
        toast({
          title: "Warning",
          description: "Could not load locations and departments. Please refresh the page.",
          variant: "destructive",
        })
      } finally {
        setLoadingData(false)
      }
    }

    loadData()
  }, [toast])

  const updateField = useCallback((field: keyof FormData, value: string) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value }

      // Clear department when switching from staff to non-staff
      if (field === "userType" && value === "non-staff") {
        updated.departmentId = ""
      }

      return updated
    })
    setErrors([]) // Clear errors when user types
  }, [])

  const validate = useCallback((): boolean => {
    const newErrors: string[] = []

    if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.push("Valid email address is required")
    }

    if (!formData.fullName || formData.fullName.trim().length < 3) {
      newErrors.push("Full name is required (minimum 3 characters)")
    }

    if (!formData.telephone || !/^[0-9+\-\s()]+$/.test(formData.telephone)) {
      newErrors.push("Valid telephone number is required")
    }

    if (!formData.userType) {
      newErrors.push("User type is required")
    }

    if (!formData.locationId) {
      newErrors.push("Location is required")
    }

    if (formData.userType === "staff" && !formData.departmentId) {
      newErrors.push("Department is required for staff users")
    }

    setErrors(newErrors)
    return newErrors.length === 0
  }, [formData])

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()

      if (!validate()) {
        return
      }

      setIsLoading(true)
      setErrors([])

      try {
        const response = await fetch("/api/auth/register-v2", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: formData.email.toLowerCase().trim(),
            fullName: formData.fullName.trim(),
            telephone: formData.telephone.trim(),
            userType: formData.userType,
            locationId: formData.locationId ? Number.parseInt(formData.locationId) : null,
            departmentId: formData.departmentId ? Number.parseInt(formData.departmentId) : null,
          }),
        })

        const data = await response.json()

        // Check if registration was successful (201 or 200 status codes)
        if (response.status === 201 || response.status === 200 || data.success) {
          toast({
            title: "✅ Registration Successful!",
            description:
              "Your account has been created successfully. You will be contacted by an administrator once your account is activated.",
            duration: 7000,
          })
          onSuccess()
        } else {
          // Handle error response
          const errorMessages = data.details || [data.error || "Registration failed"]
          setErrors(errorMessages)

          toast({
            title: "❌ Registration Failed",
            description: errorMessages[0],
            variant: "destructive",
          })
        }
      } catch (error: any) {
        console.error("Registration error:", error)

        // Even if there's a network error, the user might have been created
        // Show a more helpful message
        toast({
          title: "⚠️ Registration Status Unknown",
          description: "Your account may have been created. Please contact support if you cannot login, or try again.",
          duration: 7000,
        })

        setErrors(["Network error occurred. Your account may have been created. Please contact support or try again."])
      } finally {
        setIsLoading(false)
      }
    },
    [formData, validate, toast, onSuccess],
  )

  return (
    <Card className="w-full max-w-lg mx-auto">
      <CardHeader>
        <CardTitle>Create Your Account</CardTitle>
        <CardDescription>
          Enter your corporate email if you are a staff and your private email if non-staff to register
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {errors.length > 0 && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Please fix the following errors:</AlertTitle>
              <AlertDescription>
                <ul className="list-disc list-inside space-y-1 mt-2">
                  {errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            <FormField id="email" label="Email Address *" icon={Mail} hint="Use your company email address">
              <Input
                id="email"
                type="email"
                placeholder="your.email@qccgh.com"
                value={formData.email}
                onChange={(e) => updateField("email", e.target.value)}
                className="pl-10"
                autoFocus
                required
              />
            </FormField>

            <FormField
              id="userType"
              label="User Type *"
              hint={
                formData.userType === "staff"
                  ? "You are a QCC employee"
                  : "You are an external user (contractor, client, or service provider)"
              }
            >
              <select
                id="userType"
                value={formData.userType}
                onChange={(e) => updateField("userType", e.target.value as "staff" | "non-staff")}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                required
              >
                <option value="staff">Staff (QCC Employee)</option>
                <option value="non-staff">Non-Staff (External/Client)</option>
              </select>
            </FormField>

            <FormField
              id="locationId"
              label="Location/Branch *"
              icon={MapPin}
              hint="Select the office or branch where you are based"
            >
              <select
                id="locationId"
                value={formData.locationId}
                onChange={(e) => updateField("locationId", e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background pl-10 pr-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                required
                disabled={loadingData}
              >
                <option value="">Select your location...</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                    {location.region ? ` (${location.region})` : ""}
                  </option>
                ))}
              </select>
            </FormField>

            {formData.userType === "staff" && (
              <FormField
                id="departmentId"
                label="Department *"
                icon={Building2}
                hint="Select the department you work in"
              >
                <select
                  id="departmentId"
                  value={formData.departmentId}
                  onChange={(e) => updateField("departmentId", e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background pl-10 pr-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  required
                  disabled={loadingData}
                >
                  <option value="">Select your department...</option>
                  {departments.length === 0 && !loadingData && <option disabled>No departments available</option>}
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </FormField>
            )}

            <FormField
              id="fullName"
              label="Full Name *"
              icon={User}
              hint="This will be displayed on your profile and documents"
            >
              <Input
                id="fullName"
                type="text"
                placeholder="Enter your full name"
                value={formData.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                className="pl-10"
                required
              />
            </FormField>

            <FormField id="telephone" label="Telephone *" icon={Phone} hint="Your contact number for communication">
              <Input
                id="telephone"
                type="tel"
                placeholder="+233 XX XXX XXXX"
                value={formData.telephone}
                onChange={(e) => updateField("telephone", e.target.value)}
                className="pl-10"
                required
              />
            </FormField>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>What happens next?</AlertTitle>
              <AlertDescription className="text-xs space-y-1">
                <p>
                  • Your account will be created with a default password: <strong>password</strong>
                </p>
                <p>• An administrator will review and activate your account</p>
                <p>
                  • <strong>You will be contacted</strong> when your account is activated
                </p>
                <p>• After activation, login with your email and the default password</p>
                <p>• You'll be required to change your password on first login</p>
              </AlertDescription>
            </Alert>
          </div>
        </CardContent>

        <CardFooter className="flex justify-between">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
            Cancel
          </Button>

          <Button type="submit" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating Account...
              </>
            ) : (
              "Create Account"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}

export default memo(RegistrationWizard)
