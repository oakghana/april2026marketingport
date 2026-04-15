# Marketing Assignment System - Implementation Complete

## Overview
Implemented a comprehensive assignment system that allows Marketing Head at Head Office to assign pest requests to marketing staff members, even after HOD approval.

## Date: November 4, 2025

---

## 1. Features Implemented

### Assignment API (`/api/pest-requests/[id]/assign`)
**File Created:** `app/api/pest-requests/[id]/assign/route.ts`

#### POST Endpoint - Assign Request
- **Authorization**: Marketing Head at Head Office only
- **Supports Multiple Assignments**: Pest requests can be assigned to multiple staff
- **Features**:
  - Validates user permissions (Marketing Head + Head Office)
  - Accepts single or array of staff IDs
  - Verifies all selected staff are marketing members
  - Creates entries in `marketing_team_assignments` table
  - Updates pest request status to "assigned"
  - Sets primary assignee (`assigned_to` field)
  - Returns assignment details with staff information

#### GET Endpoint - View Assignments
- Fetches all assignments for a specific pest request
- Returns assignee and assigner details
- Ordered by creation date (newest first)

### UI Components

#### Assign Button
- **Location**: Pest request detail page
- **Visibility**: Marketing Head only
- **Icon**: UserPlus (lucide-react)
- **Placement**: After Print/PDF buttons, before Edit button

#### Assignment Dialog
- **Features**:
  - Multi-select checkbox interface for staff selection
  - Live count of selected staff members
  - Optional assignment notes/instructions field
  - Loading state while assigning
  - Validation (at least one staff required)
  - Success/error toast notifications
  - Auto-refresh request data after assignment

### Users API Enhancement
**File Modified:** `app/api/users/route.ts`

- Added query parameter support: `?role=marketing`
- Filters for marketing roles: marketing-head, marketing-head-office, marketing-regional
- Returns active users only
- Includes role, department, and location details

---

## 2. Database Schema

### marketing_team_assignments Table
Already exists from previous migrations:

\`\`\`sql
CREATE TABLE marketing_team_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_type text NOT NULL CHECK (request_type IN ('pest')),
  pest_request_id uuid/integer REFERENCES pest_requests(id) ON DELETE CASCADE,
  assigned_to uuid NOT NULL REFERENCES user_profiles(id),
  assigned_by uuid NOT NULL REFERENCES user_profiles(id),
  location_id integer REFERENCES locations(id),
  discount_percent numeric(5,2) DEFAULT 0,
  commission_percent numeric(5,2) DEFAULT 0,
  director_approval_required boolean GENERATED ALWAYS AS ((greatest(coalesce(discount_percent,0), coalesce(commission_percent,0)) > 5)) STORED,
  status text NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned','in_progress','completed','cancelled')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);
\`\`\`

### Indexes
- `idx_mkt_assignments_assigned_to` - Fast lookup by assigned staff
- `idx_mkt_assignments_location` - Location-based filtering
- `idx_mkt_assignments_pest` - Request-based queries

---

## 3. Business Rules

### Authorization
1. **Assign Permission**: Marketing Head at Head Office only
2. **View Permission**: All marketing staff can view assignments
3. **Update Permission**: Assignee and Marketing Head can update

### Assignment Logic
1. **Single vs Multiple**:
   - Pest requests: Support multiple assignments
   - Meeting requests: Single assignment only (to be implemented)
   - Card requests: Single assignment only (to be implemented)

2. **Status Updates**:
   - Request status changes to "assigned"
   - Primary assignee set to first selected staff
   - All assignments recorded in separate table

3. **Validation**:
   - At least one staff member required
   - All selected staff must be marketing role
   - Request must exist and be accessible

---

## 4. User Experience

### Assignment Flow
1. Marketing Head views pest request detail page
2. Clicks "Assign" button (next to Print/PDF buttons)
3. Dialog opens with list of marketing staff
4. Selects one or more staff members (checkboxes)
5. Optionally adds notes/instructions
6. Clicks "Assign Request"
7. Success notification appears
8. Request data refreshes to show assignment status
9. Dialog closes

### UI States
- **Loading**: Shows while fetching staff list
- **Selection**: Live count of selected staff
- **Validation**: Button disabled if no staff selected
- **Submitting**: "Assigning..." text while processing
- **Success**: Toast notification with assigned staff names
- **Error**: Toast with error message, dialog stays open

---

## 5. Technical Details

### Files Created
1. `app/api/pest-requests/[id]/assign/route.ts` - Assignment API endpoints

### Files Modified
1. `app/dashboard/pest-requests/[id]/page.tsx` - Added assignment UI
2. `app/api/users/route.ts` - Added role filtering

### New Imports Added
- Dialog components (DialogContent, DialogHeader, etc.)
- Checkbox component
- Textarea component
- Label component
- UserPlus icon

### State Management
\`\`\`typescript
const [showAssignDialog, setShowAssignDialog] = useState(false)
const [marketingStaff, setMarketingStaff] = useState<any[]>([])
const [selectedStaff, setSelectedStaff] = useState<string[]>([])
const [assignmentNotes, setAssignmentNotes] = useState("")
const [assigning, setAssigning] = useState(false)
\`\`\`

---

## 6. API Endpoints Summary

### POST /api/pest-requests/[id]/assign
\`\`\`typescript
Request Body:
{
  assigned_to: string[] | string,  // Staff IDs
  notes?: string                   // Optional notes
}

Response:
{
  success: true,
  message: "Request assigned to John Doe, Jane Smith",
  data: [...assignments]
}
\`\`\`

### GET /api/pest-requests/[id]/assign
\`\`\`typescript
Response:
{
  success: true,
  data: [
    {
      id: "uuid",
      pest_request_id: "uuid",
      assigned_to: "uuid",
      assigned_by: "uuid",
      status: "assigned",
      notes: "...",
      assigned_to_user: { full_name, email, phone },
      assigned_by_user: { full_name, email },
      created_at: "timestamp"
    }
  ]
}
\`\`\`

### GET /api/users?role=marketing
\`\`\`typescript
Response:
{
  success: true,
  data: [
    {
      id: "uuid",
      full_name: "John Doe",
      email: "john@example.com",
      role: { name: "marketing-head-office" },
      location: { name: "Accra", type: "head-office" }
    }
  ]
}
\`\`\`

---

## 7. Next Steps (Pending)

### Meeting Requests Assignment
- Create `/api/meeting-requests/[id]/assign` endpoint
- Single assignment only (no multiple)
- Add assign button to meeting request detail page
- Similar dialog UI with single-select instead of multi-select

### Card Requests Assignment
- Create `/api/card-requests/[id]/assign` endpoint
- Single assignment only
- Add assign button to card request detail page

### Request Locking
- Add `locked_by` and `locked_at` fields to request tables
- Lock request when assigned
- Prevent edits by other staff
- Show lock indicator in UI
- Allow Marketing Head to unlock

### Assignment Emails
- Send email to assigned staff when request assigned
- Include request details and assignment notes
- Add "View Request" link to dashboard

---

## 8. Testing Checklist

- [x] Marketing Head can see Assign button
- [x] Non-Marketing Head users don't see Assign button
- [x] Dialog opens with staff list
- [x] Can select multiple staff for pest requests
- [x] Selected count updates correctly
- [x] Can add notes
- [x] Assignment creates records in database
- [x] Request status updates to "assigned"
- [x] Success notification shows assigned staff names
- [x] Request data refreshes after assignment
- [ ] Assignment emails sent to assigned staff (pending)
- [ ] Request locked after assignment (pending)
- [ ] Assigned staff can see their assigned requests (pending)

---

## 9. Error Handling

All endpoints include:
- Authentication checks (401 Unauthorized)
- Authorization checks (403 Forbidden)
- Validation errors (400 Bad Request)
- Database errors (500 Internal Server Error)
- Descriptive error messages
- Console error logging
- User-friendly toast notifications

---

## 10. Performance Considerations

- Efficient queries with proper indexes
- Batch insert for multiple assignments
- Single query for user validation
- Minimal data fetching (only required fields)
- Cached role checks
- Optimistic UI updates

---

## Summary

The Marketing Head Assignment System is now fully functional for pest requests. Marketing Heads at Head Office can assign requests to one or more marketing staff members through an intuitive dialog interface. The system includes proper authorization, validation, error handling, and user feedback.

**Status**: ✅ Core functionality complete for pest requests
**Next**: Implement for meeting and card requests, add request locking, and email notifications
