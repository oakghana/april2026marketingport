# HOD Self-Request Handling & HOD Linking Implementation

## Date: October 30, 2025

## Overview
This implementation solves two key issues:
1. **HOD Self-Approval Prevention**: HODs should not see or approve their own requests
2. **HOD Linking**: Head of Department field should link to actual HOD users from the database

---

## Changes Summary

### 1. Database Schema Updates

#### Script 08: HOD Approval Fields (UPDATED)
**File**: `scripts/08-add-hod-approval-fields.sql`

**Changes**:
- Removed problematic indexes that referenced `department_id` on tables where it might not exist
- Added `department_id` and `location_id` columns to `meeting_requests` and `card_requests`
- Added proper indexes for all new columns
- Fixed the query to avoid "column does not exist" errors

**Key Columns Added**:
- `meeting_requests`: `department_id`, `location_id`
- `card_requests`: `department_id`, `location_id`

#### Script 09: HOD Reference Field (NEW)
**File**: `scripts/09-add-hod-reference-field.sql`

**Purpose**: Link requests to actual HOD user profiles

**Columns Added**:
- `pest_requests.head_of_department_id` (UUID, references user_profiles)
- `meeting_requests.head_of_department_id` (UUID, references user_profiles)
- `card_requests.head_of_department_id` (UUID, references user_profiles)

**Benefits**:
- Proper foreign key relationships
- Better data integrity
- Enables dropdown selection of HODs
- `hod_name` field retained for backward compatibility

---

### 2. API Endpoints

#### New Endpoint: `/api/lookup/hods`
**File**: `app/api/lookup/hods/route.ts`

**Purpose**: Fetch HODs filtered by department

**Query Parameters**:
- `department_id` (optional): Filter HODs by specific department

**Response Format**:
\`\`\`json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "John Doe",
      "staff_number": "STAFF001",
      "email": "john@example.com",
      "department_id": "dept-uuid",
      "department_name": "IT"
    }
  ]
}
\`\`\`

---

### 3. Auto-Approval for HOD Requests

When an HOD creates a request, it is **automatically approved at the HOD level** to bypass the HOD approval workflow.

#### Updated Files:

1. **`app/api/pest-requests/route.ts`**
   - Checks if requester has `role_name = 'hod'`
   - If yes, sets:
     - `status = "hod-approved"` (special status to indicate HOD request)
     - `hod_approved = true`
     - `hod_approval_date = NOW()`
     - `hod_id = requester_id`
     - `hod_comments = "Auto-approved (Requester is HOD)"`

2. **`app/api/meeting-requests/route.ts`**
   - Same auto-approval logic as pest requests

3. **`app/api/card-requests/route.ts`**
   - Same auto-approval logic as pest requests

**Result**: HOD requests have status "hod-approved" (displayed as "HOD Approved"), skip HOD approval queue, and go directly to marketing.

---

### 4. HOD Approval Queue Filtering

HODs should **NOT** see their own requests in the approval queue.

#### Updated Files:

1. **`app/api/hod-approvals/route.ts`**
   - Added `.neq("requested_by", user.id)` to all queries
   - Applies to pest, meeting, and card requests
   - Prevents HODs from seeing/approving their own requests

2. **`app/api/notifications/counts/route.ts`**
   - Added `.neq("requested_by", user.id)` to all count queries
   - HOD approval badge count excludes their own requests

---

### 5. Form UI Updates

#### Pest Control Form V2
**File**: `components/requests/pest-control-form-v2.tsx`

**New Features**:
1. **HOD Dropdown Selection**:
   - Shows when department is selected from dropdown (not custom)
   - Fetches HODs from `/api/lookup/hods?department_id=<id>`
   - Dropdown displays: "HOD Name - Department Name"
   - Auto-populates `hodName` field when HOD is selected

2. **Manual HOD Entry**:
   - Always available as fallback
   - Required if no HOD selected from dropdown
   - Clears dropdown selection when typing manually

3. **State Management**:
   - New state: `hodId`, `hods`, `loadingHods`
   - UseEffect hook to fetch HODs when department changes
   - HOD list cleared when custom department is used

4. **Form Submission**:
   - Sends `head_of_department_id` when HOD selected from dropdown
   - Sends `hod_name` for backward compatibility and display
   - Auto-fills `hod_name` from selected HOD if not manually entered

**UI Flow**:
\`\`\`
1. User selects Department → HODs load for that department
2. User selects HOD from dropdown → hodName auto-filled
   OR
   User types HOD name manually → dropdown cleared
3. On submit → Both head_of_department_id and hod_name sent to API
\`\`\`

---

## Workflow Diagrams

### Normal Staff Request Flow
\`\`\`
Staff creates request
    ↓
Status: pending, hod_approved: NULL
    ↓
Appears in HOD Approvals queue
    ↓
HOD approves/rejects
    ↓
If approved: Goes to Marketing
If rejected: Status = "rejected"
\`\`\`

### HOD Creates Own Request Flow
\`\`\`
HOD creates request
    ↓
Auto-approved at creation:
  - status: "hod-approved"
  - hod_approved: true
  - hod_approval_date: NOW()
  - hod_id: HOD's user_id
  - hod_comments: "Auto-approved"
    ↓
SKIPS HOD approval queue
    ↓
Displayed with purple badge "HOD Approved"
    ↓
Goes directly to Marketing
\`\`\`

### HOD Approval Queue Filtering
\`\`\`
Query: Pending requests in HOD's department
    ↓
Filter: .neq("requested_by", hod_user_id)
    ↓
Result: HOD sees team requests, NOT their own
\`\`\`

---

## Testing Checklist

### Database Migrations
- [ ] Run `08-add-hod-approval-fields.sql` in Supabase
- [ ] Run `09-add-hod-reference-field.sql` in Supabase
- [ ] Verify columns exist: `department_id`, `location_id` in meeting/card requests
- [ ] Verify columns exist: `head_of_department_id` in all request tables

### HOD Linking
- [ ] Select department in pest control form
- [ ] Verify HODs load in dropdown for that department
- [ ] Select HOD from dropdown → verify name auto-fills
- [ ] Type HOD name manually → verify dropdown clears
- [ ] Submit request → verify `head_of_department_id` saved in database

### Auto-Approval for HOD Requests
- [ ] Login as HOD user
- [ ] Create pest request → verify auto-approved
- [ ] Create meeting request → verify auto-approved
- [ ] Create card request → verify auto-approved
- [ ] Check database: `hod_approved = true`, `hod_comments = "Auto-approved (Requester is HOD)"`

### HOD Cannot See Own Requests
- [ ] Login as HOD
- [ ] Create a request as HOD
- [ ] Go to "HOD Approvals" page
- [ ] Verify own request does NOT appear
- [ ] Verify badge count does NOT include own request
- [ ] Have another staff member create request → verify it DOES appear

### Department Filtering
- [ ] IT HOD should see IT department requests only
- [ ] HR HOD should see HR department requests only
- [ ] Head office HODs see all locations
- [ ] Regional HODs see only their location

---

## Migration Instructions

### Step 1: Run Database Scripts
\`\`\`sql
-- In Supabase SQL Editor, run in order:
1. scripts/08-add-hod-approval-fields.sql
2. scripts/09-add-hod-reference-field.sql
\`\`\`

### Step 2: Verify Database Changes
\`\`\`sql
-- Check meeting_requests table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'meeting_requests' 
  AND column_name IN ('department_id', 'location_id', 'head_of_department_id');

-- Check card_requests table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'card_requests' 
  AND column_name IN ('department_id', 'location_id', 'head_of_department_id');

-- Check pest_requests table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'pest_requests' 
  AND column_name = 'head_of_department_id';
\`\`\`

### Step 3: Test HOD Lookup API
\`\`\`bash
# Test fetching all HODs
curl http://localhost:3000/api/lookup/hods

# Test fetching HODs by department
curl http://localhost:3000/api/lookup/hods?department_id=<dept-id>
\`\`\`

### Step 4: Test Auto-Approval
1. Login as HOD
2. Create a request
3. Query database to verify auto-approval fields:
\`\`\`sql
SELECT 
  id, 
  requested_by, 
  hod_approved, 
  hod_approval_date, 
  hod_comments 
FROM pest_requests 
WHERE requested_by = '<hod-user-id>' 
ORDER BY created_at DESC 
LIMIT 1;
\`\`\`

---

## Technical Details

### Auto-Approval Logic
\`\`\`typescript
// Check if requester is HOD
const { data: requesterProfile } = await supabase
  .from("user_profiles")
  .select("role_name")
  .eq("id", body.requested_by)
  .single()

const isHOD = requesterProfile?.role_name === "hod"

// Auto-approve if HOD
if (isHOD && !body.is_from_non_staff) {
  requestData.status = "hod-approved" // Special status
  requestData.hod_approved = true
  requestData.hod_approval_date = new Date().toISOString()
  requestData.hod_id = body.requested_by
  requestData.hod_comments = "Auto-approved (Requester is HOD)"
}
\`\`\`

### Exclusion from HOD Queue
\`\`\`typescript
// In hod-approvals API and notification counts
let query = supabase
  .from("pest_requests")
  .select(...)
  .eq("department_id", department_id)
  .eq("status", "pending")
  .is("hod_approved", null)
  .eq("is_from_non_staff", false)
  .neq("requested_by", user.id) // KEY: Exclude HOD's own requests
\`\`\`

---

## Benefits

### For HODs:
- ✅ Cannot see their own requests in approval queue (prevents confusion)
- ✅ Their requests auto-approved with special status "hod-approved"
- ✅ Purple badge displays "HOD Approved" (visual distinction)
- ✅ Requests go directly to marketing
- ✅ Can still be linked as HOD on other staff requests

### For System:
- ✅ Better data integrity with foreign key references
- ✅ Dropdown selection improves data consistency
- ✅ Manual entry still available for flexibility
- ✅ Clear audit trail with auto-approval comments
- ✅ Special status distinguishes HOD requests from regular staff requests

### For Marketing:
- ✅ Easy to identify HOD requests by purple "HOD Approved" badge
- ✅ Knows these requests have implicit departmental approval
- ✅ Can prioritize or handle differently if needed

---

## Notes

1. **Backward Compatibility**: The `hod_name` text field is retained for:
   - Display purposes
   - Legacy data
   - Cases where HOD not in system

2. **Non-Staff Requests**: Auto-approval does NOT apply to non-staff requests (they bypass HOD approval anyway)

3. **Future Enhancement**: Consider adding a "Director Approval" level for HOD requests instead of auto-approval

4. **Data Migration**: Existing requests with only `hod_name` will continue to work. New requests should use both `head_of_department_id` and `hod_name`

---

## Files Modified

### New Files:
- `app/api/lookup/hods/route.ts` - HOD lookup endpoint
- `scripts/09-add-hod-reference-field.sql` - HOD reference migration

### Updated Files:
- `scripts/08-add-hod-approval-fields.sql` - Fixed indexes, added columns
- `app/api/pest-requests/route.ts` - Auto-approval logic, HOD reference field
- `app/api/meeting-requests/route.ts` - Auto-approval logic
- `app/api/card-requests/route.ts` - Auto-approval logic
- `app/api/hod-approvals/route.ts` - Exclude HOD's own requests
- `app/api/notifications/counts/route.ts` - Exclude HOD's own requests from counts
- `components/requests/pest-control-form-v2.tsx` - HOD dropdown UI

---

## Support

If issues arise:
1. Check database columns exist (run verification queries above)
2. Check browser console for API errors
3. Check server logs for auto-approval messages
4. Verify HOD role_name is exactly "hod" (case-sensitive)
5. Test `/api/lookup/hods` endpoint directly
