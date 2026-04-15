# Delete Protection Implementation - Complete

## Overview
Implemented comprehensive delete protection for pest requests to prevent deletion when management is working on or has worked on the request.

## Protection Rules

### ✅ Requests CANNOT Be Deleted If:

1. **HOD Has Approved**
   - Check: `hod_approved_by` or `hod_approved_at` fields exist
   - Message: "Cannot delete this request - it has been reviewed and approved by the Head of Department. Please contact management for assistance."
   - HTTP Status: 403 Forbidden

2. **Marketing Team Has Created an Estimate**
   - Check: Record exists in `estimates_table` with matching `pest_request_id`
   - Message: "Cannot delete this request - the marketing team has already started working on it. Please contact management for assistance."
   - HTTP Status: 403 Forbidden

3. **Request Has Marketing Assignment**
   - Check: Record exists in `marketing_team_assignments` with matching `pest_request_id`
   - Message: "Cannot delete this request - it is currently assigned to the marketing team for review. Please contact management for assistance."
   - HTTP Status: 403 Forbidden

4. **Request Is Approved or Completed**
   - Check: `status` is "approved" or "completed"
   - Message: "Approved or completed requests cannot be deleted"
   - HTTP Status: 400 Bad Request

### ✅ Users Can Still:
- **Create multiple new requests** - No restrictions on POST operations
- **Edit pending requests** - PATCH operations not affected
- **Delete clean requests** - Requests without estimates, assignments, or HOD approval

## Implementation Details

### Backend Changes

#### File: `app/api/pest-requests/[id]/route.ts`

**Enhanced DELETE endpoint** (Lines 341-424):

\`\`\`typescript
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()

    // Fetch request with HOD approval fields
    const { data: existing, error: fetchError } = await supabase
      .from("pest_requests")
      .select("status, hod_approved_by, hod_approved_at")
      .eq("id", id)
      .single()

    if (fetchError) {
      console.error("[v0] Error fetching pest request before delete:", fetchError)
      return NextResponse.json({ success: false, error: fetchError.message }, { status: 500 })
    }

    // Check 1: Status protection
    const status = existing?.status?.toLowerCase()
    if (status && ["approved", "completed"].includes(status)) {
      return NextResponse.json(
        { success: false, error: "Approved or completed requests cannot be deleted" },
        { status: 400 },
      )
    }

    // Check 2: HOD approval protection
    if (existing?.hod_approved_by || existing?.hod_approved_at) {
      return NextResponse.json(
        { 
          success: false, 
          error: "Cannot delete this request - it has been reviewed and approved by the Head of Department. Please contact management for assistance." 
        },
        { status: 403 },
      )
    }

    // Check 3: Estimate existence protection
    const { data: estimate, error: estimateError } = await supabase
      .from("estimates_table")
      .select("id")
      .eq("pest_request_id", id)
      .maybeSingle()

    if (estimateError) {
      console.error("[v0] Error checking estimate before delete:", estimateError)
      return NextResponse.json({ success: false, error: estimateError.message }, { status: 500 })
    }

    if (estimate) {
      return NextResponse.json(
        { 
          success: false, 
          error: "Cannot delete this request - the marketing team has already started working on it. Please contact management for assistance." 
        },
        { status: 403 },
      )
    }

    // Check 4: Marketing assignment protection
    const { data: assignments, error: assignmentError } = await supabase
      .from("marketing_team_assignments")
      .select("id")
      .eq("pest_request_id", id)
      .limit(1)

    if (assignmentError) {
      console.error("[v0] Error checking assignments before delete:", assignmentError)
      return NextResponse.json({ success: false, error: assignmentError.message }, { status: 500 })
    }

    if (assignments && assignments.length > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: "Cannot delete this request - it is currently assigned to the marketing team for review. Please contact management for assistance." 
        },
        { status: 403 },
      )
    }

    // All checks passed - proceed with deletion
    const { error } = await supabase.from("pest_requests").delete().eq("id", id)

    if (error) {
      console.error("[v0] Error deleting pest request:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[v0] Error in pest request deletion:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
\`\`\`

### Frontend Integration

**Both delete handlers already implemented proper error handling:**

#### 1. Pest Requests List Page
File: `app/dashboard/pest-requests/page.tsx` (Lines 432-458)

\`\`\`typescript
const handleDelete = async (requestId: string) => {
  // ... confirmation dialog ...

  try {
    const response = await fetch(`/api/pest-requests/${requestId}`, {
      method: "DELETE",
    })

    if (!response.ok) {
      const body = await response.json().catch(() => ({ error: "Unable to delete request" }))
      throw new Error(body.error || "Unable to delete request")
    }

    toast({ title: "Request deleted", description: "The pest request was successfully removed." })
    setRequests((prev) => prev.filter((request) => request.id !== requestId))
  } catch (error: any) {
    // 👇 Displays our custom error messages
    toast({
      title: "Delete failed",
      description: error?.message || "This request could not be deleted. It may already be approved.",
      variant: "destructive",
    })
  }
}
\`\`\`

#### 2. Request Detail Page
File: `app/dashboard/pest-requests/[id]/page.tsx` (Lines 499-527)

\`\`\`typescript
const handleDelete = async () => {
  // ... confirmation dialog ...

  try {
    const response = await fetch(`/api/pest-requests/${request.id}`, {
      method: "DELETE",
    })

    if (!response.ok) {
      const body = await response.json().catch(() => ({ error: "Unable to delete request" }))
      throw new Error(body.error || "Unable to delete request")
    }

    toast({
      title: "Request deleted",
      description: "The pest request was removed successfully.",
    })
    router.push("/dashboard/pest-requests")
  } catch (error: any) {
    // 👇 Displays our custom error messages
    toast({
      title: "Delete failed",
      description: error?.message || "This request could not be deleted. It may already be approved.",
      variant: "destructive",
    })
  }
}
\`\`\`

## User Experience

### Success Case (Clean Request)
\`\`\`
DELETE /api/pest-requests/123
→ 200 OK
{ "success": true }
→ Toast: "Request deleted - The pest request was successfully removed."
\`\`\`

### Protected Case 1 (Has Estimate)
\`\`\`
DELETE /api/pest-requests/456
→ 403 Forbidden
{ 
  "success": false, 
  "error": "Cannot delete this request - the marketing team has already started working on it. Please contact management for assistance." 
}
→ Toast (red): "Delete failed - Cannot delete this request - the marketing team has already started working on it. Please contact management for assistance."
\`\`\`

### Protected Case 2 (HOD Approved)
\`\`\`
DELETE /api/pest-requests/789
→ 403 Forbidden
{ 
  "success": false, 
  "error": "Cannot delete this request - it has been reviewed and approved by the Head of Department. Please contact management for assistance." 
}
→ Toast (red): "Delete failed - Cannot delete this request - it has been reviewed and approved by the Head of Department. Please contact management for assistance."
\`\`\`

### Protected Case 3 (Marketing Assignment)
\`\`\`
DELETE /api/pest-requests/101
→ 403 Forbidden
{ 
  "success": false, 
  "error": "Cannot delete this request - it is currently assigned to the marketing team for review. Please contact management for assistance." 
}
→ Toast (red): "Delete failed - Cannot delete this request - it is currently assigned to the marketing team for review. Please contact management for assistance."
\`\`\`

## Database Tables Referenced

1. **pest_requests**
   - `id` - Request identifier
   - `status` - Request status (approved, completed, pending, etc.)
   - `hod_approved_by` - UUID of HOD who approved
   - `hod_approved_at` - Timestamp of HOD approval

2. **estimates_table**
   - `id` - Estimate identifier
   - `pest_request_id` - Foreign key to pest_requests

3. **marketing_team_assignments**
   - `id` - Assignment identifier
   - `pest_request_id` - Foreign key to pest_requests

## Testing Checklist

- [x] ✅ No syntax errors in route file
- [ ] Test Case 1: Delete clean pending request → Should succeed
- [ ] Test Case 2: Delete request with estimate → Should fail with estimate message
- [ ] Test Case 3: Delete HOD-approved request → Should fail with HOD message
- [ ] Test Case 4: Delete assigned request → Should fail with assignment message
- [ ] Test Case 5: Delete completed request → Should fail with status message
- [ ] Test Case 6: Create multiple new requests → Should work normally
- [ ] Test Case 7: Toast displays full error message → Verify UI shows complete message

## Benefits

✅ **Data Integrity** - Prevents accidental deletion of requests under management review
✅ **Workflow Protection** - Ensures marketing team's work (estimates) is preserved
✅ **Clear Communication** - User-friendly error messages explain why deletion failed
✅ **No Impact on Creation** - Users can still create unlimited new requests
✅ **Consistent Pattern** - Follows same protection logic as release/claim endpoints
✅ **Proper HTTP Codes** - Uses 403 for forbidden operations, 400 for validation errors

## Related Features

This implementation complements:
- **Release Protection** (`app/api/requests/[id]/release/route.ts`) - Cannot release if estimate exists
- **Claim Protection** (`app/api/requests/[id]/claim/route.ts`) - Cannot claim if estimate exists
- **Marketing Head Permissions** - Head can release stuck assignments, but not delete protected requests

## Notes

- Protection applies to ALL users (staff, clients, HOD, marketing, admin)
- Management must manually resolve protected requests (cannot delete via UI)
- Frontend confirmation dialog still asks before attempting delete
- Error messages guide users to "contact management for assistance"
- Uses `maybeSingle()` for estimate check to handle missing records gracefully
- Uses `limit(1)` for assignment check for performance (only need to know if any exist)
