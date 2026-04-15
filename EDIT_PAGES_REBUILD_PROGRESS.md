# Edit Pages Rebuild Progress

## Objective
Make all edit pages look identical to their corresponding create/new pages by reusing the same form components.

## Pattern Established

### 1. Edit Page Structure
\`\`\`typescript
// Before: 450+ lines with duplicate form logic
// After: ~70 lines, thin wrapper

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Edit Request</h1>
          <p className="text-muted-foreground">Update your pest control request</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Request Details</CardTitle>
          <CardDescription>Modify the details of your request below</CardDescription>
        </CardHeader>
        <CardContent>
          <FormComponent editMode={true} requestId={id as string} />
        </CardContent>
      </Card>
    </div>
  )
}
\`\`\`

### 2. Form Component Enhancements

**Props Interface:**
\`\`\`typescript
interface FormProps {
  editMode?: boolean
  requestId?: string
}

export function FormComponent({ editMode = false, requestId }: FormProps) {
  // Component logic
}
\`\`\`

**Data Loading (Edit Mode):**
\`\`\`typescript
useEffect(() => {
  if (!editMode || !requestId || !user) return

  const loadRequestData = async () => {
    try {
      setLoadingRequest(true)
      const response = await fetch(`/api/resource/${requestId}`)
      const result = await response.json()

      if (!result.success) throw new Error(result.error)

      const request = result.data

      // Permission checks
      if (needsCheck && !hasPermission) {
        toast({ title: "Access Denied", variant: "destructive" })
        router.push("/dashboard/resource")
        return
      }

      // Status checks
      if (!isEditable) {
        toast({ title: "Cannot Edit", variant: "destructive" })
        router.push(`/dashboard/resource/${requestId}`)
        return
      }

      // Pre-populate all fields
      setField1(request.field1)
      setField2(request.field2)
      // ... etc

    } catch (error) {
      toast({ title: "Error", description: "Failed to load", variant: "destructive" })
      router.push("/dashboard/resource")
    } finally {
      setLoadingRequest(false)
    }
  }

  loadRequestData()
}, [editMode, requestId, user, router, toast])
\`\`\`

**Submit Handler:**
\`\`\`typescript
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault()

  const url = editMode ? `/api/resource/${requestId}` : "/api/resource"
  const method = editMode ? "PATCH" : "POST"

  const response = await fetch(url, {
    method: method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })

  const result = await response.json()

  if (response.ok && result.success) {
    toast({
      title: editMode ? "Updated" : "Created",
      description: editMode ? "Changes saved" : "Successfully created",
    })
    
    if (editMode) {
      router.push(`/dashboard/resource/${requestId}`)
    } else {
      router.push("/dashboard/resource")
    }
    router.refresh()
  }
}
\`\`\`

**Loading State:**
\`\`\`typescript
if (loadingRequest) {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
        <p className="text-muted-foreground">Loading details...</p>
      </div>
    </div>
  )
}
\`\`\`

**Button Updates:**
\`\`\`typescript
<Button type="submit" disabled={isSubmitting || loadingRequest}>
  {isSubmitting 
    ? (editMode ? "Updating..." : "Submitting...") 
    : (editMode ? "Update" : "Submit")}
</Button>
\`\`\`

## Completed Modules

### ✅ Pest Requests
- **Edit Page:** `app/dashboard/pest-requests/[id]/edit/page.tsx`
- **Form Component:** `components/requests/pest-control-form-v2.tsx`
- **Changes Made:**
  - Reduced edit page from 450+ lines to ~70 lines
  - Added `editMode` and `requestId` props to form
  - Added data loading useEffect with permission/status checks
  - Updated submit handler to use PATCH for edits
  - Added loading spinner for data fetch
  - Changed button text dynamically
- **API Endpoint:** `/api/pest-requests/[id]` - PATCH method exists, handles services properly
- **Status:** ✅ COMPLETE

### ✅ Marketing Meetings
- **Edit Page:** `app/dashboard/marketing/meetings/[id]/edit/page.tsx`
- **Form Component:** `components/requests/meeting-form.tsx`
- **Changes Made:**
  - Reduced edit page from 230+ lines to ~68 lines
  - Added `editMode` and `meetingId` props to MeetingForm
  - Added data loading useEffect with permission checks
  - Pre-populates all fields including custom values
  - Updated submit handler to use PATCH for edits
  - Added loading spinner for data fetch
  - Dynamic button text (Update Meeting vs Submit Request)
- **API Endpoint:** `/api/marketing/meetings/[id]` - PATCH method required
- **Status:** ✅ COMPLETE

## Pending Modules

### 🔄 Meeting Requests (Staff)
- **Edit Page:** Does not exist yet - needs to be created
- **Form Component:** Likely needs a form component in `components/requests/`
- **Note:** This is different from Marketing Meetings - this is the staff meeting request module
- **Status:** Not started

### 🔄 Card Requests
- **Edit Page:** Does not exist yet - needs to be created
- **Form Component:** Needs identification
- **Status:** Not started

### 🔄 Invoices
- **Edit Page:** `app/dashboard/invoices/[id]/edit/page.tsx`
- **Form Component:** Needs identification
- **Status:** Not started

### 🔄 Chemicals
- **Edit Page:** `app/dashboard/chemicals/[id]/edit/page.tsx`
- **Form Component:** Needs identification
- **Status:** Not started

### 🔄 Users (Admin)
- **Edit Page:** `app/dashboard/admin/users/[id]/edit/page.tsx`
- **Form Component:** Needs identification
- **Status:** Not started

## Benefits of New Architecture

1. **Single Source of Truth:** Form logic exists in one place
2. **Guaranteed Consistency:** Edit pages look exactly like create pages
3. **Reduced Code:** ~70% reduction in edit page code
4. **Easier Maintenance:** Changes to form affect both create and edit
5. **Better UX:** Users see familiar interface when editing
6. **Validation:** Same validation rules for create and edit

## Testing Checklist

For each completed module, verify:
- [ ] Edit page loads without errors
- [ ] All fields are pre-populated with existing data
- [ ] Custom vs standard fields work (dropdowns, custom inputs)
- [ ] Services/items are loaded correctly
- [ ] Form validation works
- [ ] Submit updates the database
- [ ] Success/error messages display
- [ ] Redirects to correct page after save
- [ ] Permissions are enforced (users can only edit own requests)
- [ ] Status restrictions work (e.g., only pending can be edited)

## Next Steps

1. Test pest-requests edit functionality end-to-end
2. Identify form components for other modules
3. Apply same pattern to meeting-requests
4. Continue with remaining modules
5. Document any module-specific considerations
