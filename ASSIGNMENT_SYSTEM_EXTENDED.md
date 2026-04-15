# Assignment System Extension - Meeting & Card Requests

## Date: November 4, 2025

## Overview
Extended the marketing assignment system to support meeting and card requests with single assignment functionality (unlike pest requests which support multiple assignments).

---

## 1. Database Schema Updates

### SQL Migration Script
**File Created:** `scripts/EXTEND_MARKETING_ASSIGNMENTS.sql`

#### Changes Made:
1. **Updated request_type constraint**: Now accepts 'pest', 'meeting', 'card'
2. **Added new columns**:
   - `meeting_request_id INTEGER` - References meeting_requests(id)
   - `card_request_id INTEGER` - References card_requests(id)
3. **Created indexes** for performance:
   - `idx_mkt_assignments_meeting`
   - `idx_mkt_assignments_card`
4. **Added validation constraint**: Ensures only ONE request type is set per assignment
5. **Updated generated column**: `request_id` now handles all three request types
6. **Helper function**: `get_assignment_request_info()` to fetch request details

#### Run This SQL:
\`\`\`sql
-- Execute in Supabase SQL Editor
scripts/EXTEND_MARKETING_ASSIGNMENTS.sql
\`\`\`

---

## 2. API Endpoints Created

### Meeting Requests Assignment
**File Created:** `app/api/meeting-requests/[id]/assign/route.ts`

#### Endpoints:
- **POST** `/api/meeting-requests/[id]/assign` - Assign to staff
- **GET** `/api/meeting-requests/[id]/assign` - Get assignment
- **DELETE** `/api/meeting-requests/[id]/assign` - Unassign

#### Features:
- ✅ Single assignment only (unlike pest requests)
- ✅ Validates if already assigned
- ✅ Returns descriptive error if duplicate assignment attempted
- ✅ Updates meeting request status to "assigned"
- ✅ Authorization: Marketing Head at Head Office only
- ✅ Validates staff is marketing role
- ✅ Includes unassign functionality

### Card Requests Assignment
**File Created:** `app/api/card-requests/[id]/assign/route.ts`

#### Endpoints:
- **POST** `/api/card-requests/[id]/assign` - Assign to staff
- **GET** `/api/card-requests/[id]/assign` - Get assignment
- **DELETE** `/api/card-requests/[id]/assign` - Unassign

#### Features:
- ✅ Single assignment only
- ✅ Validates if already assigned
- ✅ Updates card request status to "assigned"
- ✅ Authorization: Marketing Head at Head Office only
- ✅ Validates staff is marketing role
- ✅ Includes unassign functionality

---

## 3. Assignment Rules Comparison

| Feature | Pest Requests | Meeting Requests | Card Requests |
|---------|--------------|------------------|---------------|
| **Multiple Assignments** | ✅ Yes | ❌ No | ❌ No |
| **Single Assignment** | ✅ Yes | ✅ Yes | ✅ Yes |
| **Duplicate Prevention** | ➖ Allowed | ✅ Enforced | ✅ Enforced |
| **Unassign Feature** | ⏳ Pending | ✅ Implemented | ✅ Implemented |
| **Status Update** | ✅ "assigned" | ✅ "assigned" | ✅ "assigned" |
| **Location Tracking** | ✅ Yes | ✅ Yes | ❌ No* |

*Card requests don't have location_id in their schema

---

## 4. API Request/Response Examples

### Assign Meeting Request
\`\`\`typescript
POST /api/meeting-requests/123/assign

Request Body:
{
  assigned_to: "uuid-of-staff-member",
  notes: "Please handle this by Friday"
}

Success Response (200):
{
  success: true,
  message: "Request assigned to John Doe",
  data: {
    id: "assignment-uuid",
    request_type: "meeting",
    meeting_request_id: 123,
    assigned_to: "staff-uuid",
    assigned_by: "manager-uuid",
    status: "assigned",
    notes: "Please handle this by Friday",
    assigned_to_user: {
      id: "staff-uuid",
      full_name: "John Doe",
      email: "john@example.com"
    }
  }
}

Error - Already Assigned (400):
{
  error: "This meeting request is already assigned to Jane Smith. Please unassign first."
}
\`\`\`

### Unassign Request
\`\`\`typescript
DELETE /api/meeting-requests/123/assign

Success Response (200):
{
  success: true,
  message: "Assignment removed successfully"
}
\`\`\`

---

## 5. Next Steps - UI Implementation

### Meeting Request Detail Page
**File to Modify:** `app/dashboard/marketing/meetings/[id]/page.tsx`

**Additions Needed:**
1. Import Dialog, Checkbox (single-select), UserPlus icon
2. Add state for assignment:
   \`\`\`typescript
   const [showAssignDialog, setShowAssignDialog] = useState(false)
   const [selectedStaff, setSelectedStaff] = useState<string>("")
   const [assignmentNotes, setAssignmentNotes] = useState("")
   \`\`\`
3. Add "Assign" button (Marketing Head only)
4. Create assignment dialog (radio buttons for single select)
5. Add unassign functionality

### Card Request Detail Page
**File to Modify:** `app/dashboard/card-requests/[id]/page.tsx`

**Additions Needed:**
1. Same UI components as meeting requests
2. Single-select staff assignment
3. Assignment dialog
4. Unassign button for already assigned requests

---

## 6. Business Logic Differences

### Pest Requests (Multiple Assignment)
- Can assign to multiple staff simultaneously
- No duplicate check needed
- Primary assignee is first selected staff
- Used for large-scale pest control jobs

### Meeting/Card Requests (Single Assignment)
- Can only assign to ONE staff member
- Duplicate check prevents reassignment
- Must unassign before assigning to different staff
- Used for individual task management

---

## 7. Error Handling

All endpoints include:
- ✅ Authentication check (401)
- ✅ Authorization check - Marketing Head only (403)
- ✅ Request existence validation (404)
- ✅ Staff validation (404)
- ✅ Marketing role validation (400)
- ✅ Duplicate assignment prevention (400)
- ✅ Descriptive error messages
- ✅ Console logging for debugging

---

## 8. Database Constraints

### Single Request Type Constraint
\`\`\`sql
CHECK (
  (pest_request_id IS NOT NULL AND meeting_request_id IS NULL AND card_request_id IS NULL) OR
  (pest_request_id IS NULL AND meeting_request_id IS NOT NULL AND card_request_id IS NULL) OR
  (pest_request_id IS NULL AND meeting_request_id IS NULL AND card_request_id IS NOT NULL)
)
\`\`\`

This ensures each assignment record links to EXACTLY ONE request type.

---

## 9. Testing Checklist

### Meeting Requests
- [ ] Marketing Head can assign meeting request
- [ ] Cannot assign already-assigned request (error shown)
- [ ] Assignment updates request status to "assigned"
- [ ] Can fetch assignment details
- [ ] Can unassign request
- [ ] Unassign updates status back to "pending"
- [ ] Non-Marketing Head cannot assign (403 error)
- [ ] Assignment to non-marketing staff fails (400 error)

### Card Requests
- [ ] Marketing Head can assign card request
- [ ] Cannot assign already-assigned request (error shown)
- [ ] Assignment updates request status to "assigned"
- [ ] Can fetch assignment details
- [ ] Can unassign request
- [ ] Unassign updates status back to "pending"
- [ ] Non-Marketing Head cannot assign (403 error)
- [ ] Assignment to non-marketing staff fails (400 error)

---

## 10. Implementation Status

### ✅ Completed
1. Database schema extension (SQL script ready)
2. Meeting request assignment API endpoints (POST, GET, DELETE)
3. Card request assignment API endpoints (POST, GET, DELETE)
4. Single assignment validation
5. Duplicate prevention logic
6. Unassign functionality
7. Error handling and validation
8. Documentation

### ⏳ Pending
1. Run SQL migration in Supabase
2. Add UI to meeting request detail page
3. Add UI to card request detail page
4. Test all endpoints
5. Add assignment display in request lists
6. Implement assignment email notifications
7. Add request locking mechanism

---

## 11. SQL Migration Instructions

**IMPORTANT: Run this SQL script in Supabase SQL Editor BEFORE using the new endpoints**

1. Open Supabase Dashboard
2. Go to SQL Editor
3. Create new query
4. Copy contents of `scripts/EXTEND_MARKETING_ASSIGNMENTS.sql`
5. Execute
6. Verify success message: "✅ MARKETING ASSIGNMENTS TABLE EXTENDED!"

---

## Summary

The marketing assignment system now supports all three request types (pest, meeting, card) with appropriate business rules:
- **Pest**: Multiple assignments allowed
- **Meeting**: Single assignment only
- **Card**: Single assignment only

All API endpoints are implemented with proper validation, error handling, and unassign functionality. The next step is to run the SQL migration and add the UI components to the meeting and card request detail pages.

**Status**: API endpoints complete, SQL migration ready, UI implementation pending
