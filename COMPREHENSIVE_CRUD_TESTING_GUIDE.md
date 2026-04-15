# COMPREHENSIVE CRUD TESTING GUIDE
## Marketing Portal Services - Full Simulation

### Pre-Test Setup

1. **Run SQL Fix First:**
   \`\`\`sql
   -- Run FIX_CARD_FLIGHT_SCHEMA_ROUND2.sql in Supabase
   \`\`\`

2. **Test User Accounts:**
   - Eric Ansah (Marketing Head - Head Office)
   - Regional Marketing Staff
   - Regular Staff Member

---

## 1. PEST CONTROL REQUESTS

### CREATE (C)
**Endpoint:** `POST /api/pest-requests`
**UI:** `/dashboard/pest-requests/new`

**Test Steps:**
1. Login as staff member
2. Navigate to Create Pest Request
3. Fill in required fields:
   - Property type
   - Pest types (Cockroaches, Rodents, etc.)
   - Treatment areas
   - Service frequency
   - Urgency level
4. Submit form
5. **Expected:** Request created with status "pending"
6. **Verify:** Request appears in requests list with unique request number

**API Test:**
\`\`\`json
POST /api/pest-requests
{
  "property_type": "Residential",
  "pest_types": ["Cockroaches", "Ants"],
  "treatment_areas": ["Kitchen", "Living Room"],
  "service_frequency": "One-time",
  "urgency_level": "Medium",
  "description": "Test pest request"
}
\`\`\`

### READ (R)
**Endpoint:** `GET /api/pest-requests` & `GET /api/pest-requests/[id]`
**UI:** `/dashboard/pest-requests` & `/dashboard/pest-requests/[id]`

**Test Steps:**
1. View all requests list
2. **Verify:** Only user's own requests visible (for staff)
3. **Verify:** Head office sees all requests
4. **Verify:** Regional marketing sees only their location
5. Click on individual request
6. **Verify:** All details display correctly

### UPDATE (U)
**Endpoint:** `PATCH /api/pest-requests/[id]`
**UI:** `/dashboard/pest-requests/[id]/edit`

**Test Steps:**
1. Open existing request
2. Click Edit button
3. Modify urgency level or description
4. Save changes
5. **Expected:** Success message displayed
6. **Verify:** Changes reflected in request detail view

**Permission Test:**
- Staff can edit own requests (if not approved)
- Cannot edit after HOD approval
- Regional marketing cannot edit
- Admin can edit all

### DELETE (D)
**Endpoint:** `DELETE /api/pest-requests/[id]`
**UI:** Delete button on request detail page

**Test Steps:**
1. Create a test request
2. Click Delete button
3. Confirm deletion
4. **Expected:** Request removed from list
5. **Verify:** 404 when accessing deleted request ID

**Permission Test:**
- Staff can delete own pending requests
- Cannot delete approved requests
- Admin can delete all

---

## 2. MEETING REQUESTS

### CREATE (C)
**Endpoint:** `POST /api/meeting-requests`
**UI:** `/dashboard/marketing/meetings/new`

**Test Steps:**
1. Login as staff
2. Navigate to Schedule Meeting
3. Fill in:
   - Title
   - Meeting date & time
   - Location
   - Department
   - Attendee count
   - Requirements (water, snacks, lunch)
   - Purpose/Agenda
4. Submit
5. **Expected:** Request created with auto-generated request number
6. **Verify:** Appears in meetings list

**API Test:**
\`\`\`json
POST /api/meeting-requests
{
  "title": "Marketing Strategy Meeting",
  "meeting_date": "2025-12-01T10:00:00",
  "attendee_count": 15,
  "require_water": true,
  "require_snack": true,
  "require_lunch": false,
  "agenda": "Q4 review and 2026 planning"
}
\`\`\`

### READ (R)
**Endpoint:** `GET /api/meeting-requests`
**UI:** `/dashboard/marketing/meetings`

**Test Steps:**
1. View meetings list
2. **Verify:** Staff sees own meetings
3. **Verify:** Marketing head sees all meetings
4. Click meeting to view details
5. **Verify:** All fields populated correctly

### UPDATE (U)
**Endpoint:** `PATCH /api/marketing/meetings/[id]`
**UI:** `/dashboard/marketing/meetings/[id]/edit`

**Test Steps:**
1. Open meeting request
2. Click Edit
3. Change attendee count or requirements
4. Save
5. **Verify:** Changes saved
6. **Permission:** Cannot edit if already assigned

### DELETE (D)
**Endpoint:** `DELETE /api/marketing/meetings/[id]`

**Test Steps:**
1. Delete non-approved meeting
2. **Expected:** Success
3. Try deleting HOD-approved meeting
4. **Expected:** Error - cannot delete approved meeting

### ASSIGN (Special Operation)
**Endpoint:** `POST /api/meeting-requests/[id]/assign`
**UI:** Assign button on meeting detail (Marketing Head only)

**Test Steps:**
1. Login as Eric Ansah (Marketing Head)
2. Open meeting request
3. Click "Assign" button
4. Select staff member
5. Add assignment notes
6. Submit
7. **Expected:** Assignment successful
8. **Verify:** Staff member notified
9. **Verify:** Request shows "assigned" status

---

## 3. FLIGHT REQUESTS

### CREATE (C)
**Endpoint:** `POST /api/flight-requests`
**UI:** `/dashboard/marketing/flights/new`

**Test Steps:**
1. Fill in flight request form:
   - Departure city: "Accra"
   - Arrival city: "Kumasi"
   - Departure date: Future date
   - Return date: Future date after departure
   - Flight class: "Economy"
   - Number of passengers: 2
   - Passenger names: "John Doe, Jane Smith"
   - Purpose: "Site inspection"
2. Submit
3. **Expected:** Request created successfully
4. **Verify:** No "passenger_name" error

**Schema Validation:**
- ✅ `number_of_passengers` column exists
- ✅ `passenger_names` column exists
- ✅ `passenger_name` (singular) is nullable or removed

### READ (R)
**Test Steps:**
1. View `/dashboard/marketing/flights`
2. **Verify:** All flight requests visible
3. Click individual request
4. **Verify:** All details including passenger names display

### UPDATE (U)
**Endpoint:** `PATCH /api/flight-requests/[id]`

**Test Steps:**
1. Edit flight request
2. Change flight class or dates
3. Save
4. **Verify:** Updates successful

### DELETE (D)
**Test Steps:**
1. Delete pending flight request
2. **Expected:** Success
3. **Verify:** Removed from list

---

## 4. HOTEL REQUESTS

### CREATE (C)
**Endpoint:** `POST /api/hotel-requests`
**UI:** `/dashboard/marketing/hotels/new`

**Test Steps:**
1. Fill in hotel request:
   - Location: "Kumasi"
   - Check-in date: Future date
   - Check-out date: Date after check-in
   - Room type: "Standard"
   - Number of rooms: 2
   - Number of guests: 3
   - Guest names: "John Doe, Jane Smith, Bob Johnson"
   - Purpose: "Regional training"
2. Submit
3. **Expected:** Request created
4. **Verify:** All fields saved correctly

**Schema Validation:**
- ✅ `number_of_rooms` column exists
- ✅ `number_of_guests` column exists
- ✅ `guest_names` column exists
- ✅ `location` column exists

### READ (R)
**Test Steps:**
1. View hotel requests list
2. Open individual request
3. **Verify:** Guest count and names display

### UPDATE (U)
**Test Steps:**
1. Edit hotel request
2. Change number of rooms
3. Update guest names
4. Save
5. **Verify:** Changes reflected

### DELETE (D)
**Test Steps:**
1. Delete pending hotel request
2. **Expected:** Success

---

## 5. CARD REQUESTS

### CREATE (C)
**Endpoint:** `POST /api/card-requests`
**UI:** `/dashboard/card-requests/new`

**Test Steps:**
1. Fill in business card request:
   - Employee name: "John Mensah"
   - Job title: "Marketing Officer"
   - Department: Select from dropdown (should populate!)
   - Quantity: "250 cards"
   - Phone: "+233 24 123 4567"
   - Email: "john.mensah@qcc.com"
   - Card type: "Standard"
   - Urgency: "Normal"
2. Submit
3. **Expected:** Request created successfully
4. **Verify:** No "department column" error

**Schema Validation:**
- ✅ `department` column exists
- ✅ `employee_name` column exists
- ✅ `job_title` column exists
- ✅ `quantity` column exists
- ✅ `phone` column exists
- ✅ `email` column exists
- ✅ `urgency` column exists
- ✅ `design_notes` column exists

**Department Dropdown Test:**
1. Open form
2. **Verify:** Department dropdown populates with departments
3. **Expected:** No "No departments available" error
4. Select department
5. Submit
6. **Verify:** Department saved correctly

### READ (R)
**Test Steps:**
1. View card requests list
2. **Verify:** All requests visible (filtered by role)
3. Open individual request
4. **Verify:** All fields including department display

### UPDATE (U)
**Endpoint:** `PATCH /api/card-requests/[id]`

**Test Steps:**
1. Edit card request
2. Change quantity or urgency
3. Save
4. **Verify:** Updates successful

### DELETE (D)
**Test Steps:**
1. Delete pending card request
2. **Expected:** Success

### ASSIGN (Special Operation)
**Endpoint:** `POST /api/card-requests/[id]/assign`

**Test Steps:**
1. Login as Marketing Head (Eric Ansah)
2. Open card request
3. Click Assign button
4. Select staff member
5. Submit
6. **Expected:** Assignment successful (no permission error)

---

## 6. PROTOCOL SERVICES

### CREATE (C)
**Endpoint:** `POST /api/protocol-services`
**UI:** `/dashboard/marketing/protocol/new`

**Test Steps:**
1. Create protocol service request
2. Fill in service details
3. Submit
4. **Verify:** Created successfully

### READ, UPDATE, DELETE
Test similar to other services

---

## 7. ESTIMATES

### CREATE (C)
**Endpoint:** `POST /api/pest-control-estimates`
**UI:** `/dashboard/estimates/create`

**Test Steps:**
1. Create estimate from pest request
2. Add line items (chemicals/services)
3. Calculate totals
4. Save as draft
5. **Verify:** Estimate created with unique number

### READ (R)
**UI:** `/dashboard/estimates` & `/dashboard/estimates/view/[id]`

**Test Steps:**
1. View estimates list
2. **Verify:** Page title is "Draft Estimate for Approval"
3. Open individual estimate
4. **Verify:** All line items display
5. **Verify:** Can generate PDF

### UPDATE (U)
**Test Steps:**
1. Edit draft estimate
2. Modify line items or amounts
3. Save
4. **Verify:** Changes saved
5. **Permission:** Cannot edit after sent to accounts

### DELETE (D)
**Test Steps:**
1. Delete draft estimate (not sent to accounts)
2. **Expected:** Success
3. Try deleting estimate with invoice generated
4. **Expected:** Error - cannot delete

---

## PERMISSION MATRIX

| Service | Staff (Own) | Regional Marketing | Head Office Marketing Head | Admin |
|---------|-------------|-------------------|---------------------------|-------|
| **Pest Requests** |
| Create | ✅ | ✅ | ✅ | ✅ |
| Read | Own only | Location only | All | All |
| Update | Own only | ❌ | All | All |
| Delete | Own only | ❌ | All | All |
| **Meetings** |
| Create | ✅ | ✅ | ✅ | ✅ |
| Read | Own only | Location only | All | All |
| Update | Own only | ❌ | All | All |
| Delete | Own only | ❌ | All | All |
| Assign | ❌ | ❌ | ✅ | ✅ |
| **Flights** |
| Create | ✅ | ✅ | ✅ | ✅ |
| Read | Own only | Location only | All | All |
| Update | Own only | ❌ | All | All |
| Delete | Own only | ❌ | All | All |
| **Hotels** |
| Create | ✅ | ✅ | ✅ | ✅ |
| Read | Own only | Location only | All | All |
| Update | Own only | ❌ | All | All |
| Delete | Own only | ❌ | All | All |
| **Cards** |
| Create | ✅ | ✅ | ✅ | ✅ |
| Read | Own only | Location only | All | All |
| Update | Own only | ❌ | All | All |
| Delete | Own only | ❌ | All | All |
| Assign | ❌ | ❌ | ✅ | ✅ |
| **Estimates** |
| Create | ✅ | ✅ | ✅ | ✅ |
| Read | All | Location only | All | All |
| Update | ❌ | ✅ | ✅ | ✅ |
| Delete | ❌ | ❌ | ✅ | ✅ |

---

## CRITICAL FIXES APPLIED

### 1. Flight Requests Schema ✅
- Added `number_of_passengers` column
- Added `passenger_names` column (plural!)
- Made old `passenger_name` (singular) nullable

### 2. Hotel Requests Schema ✅
- Added `number_of_rooms` column
- Added `number_of_guests` column
- Added `guest_names` column
- Added `location` column

### 3. Card Requests Schema ✅
- Added `department` column
- Added `employee_name` column
- Added `job_title` column
- Added `quantity` column
- Added `phone` column
- Added `email` column
- Added `urgency` column
- Added `design_notes` column

### 4. Department Dropdown ✅
- Fixed API response parsing in `business-card-form.tsx`

### 5. Assignment Permissions ✅
- Fixed role and location normalization
- Handles `head_office` (underscore) correctly
- Eric Ansah can now assign requests

### 6. Estimates Page Title ✅
- Changed to "Draft Estimate for Approval"

---

## ERROR SCENARIOS TO TEST

### 1. Validation Errors
- Try submitting forms with missing required fields
- **Expected:** Validation error messages

### 2. Permission Errors
- Staff trying to assign requests
- **Expected:** "Unauthorized" error

### 3. Not Found Errors
- Access non-existent request ID
- **Expected:** 404 error

### 4. Constraint Violations
- ✅ FIXED: passenger_name NOT NULL
- ✅ FIXED: department column missing

---

## SUCCESS CRITERIA

All services should:
- ✅ Create without schema errors
- ✅ Display in lists correctly
- ✅ Allow editing where permitted
- ✅ Delete where permitted
- ✅ Respect role-based permissions
- ✅ Show proper error messages
- ✅ Generate notifications for approvals

---

## POST-TEST VERIFICATION

Run these queries to verify data integrity:

\`\`\`sql
-- Check all flight requests have valid data
SELECT COUNT(*) FROM flight_requests WHERE passenger_names IS NOT NULL;

-- Check all hotel requests have location
SELECT COUNT(*) FROM hotel_requests WHERE location IS NOT NULL;

-- Check all card requests have department
SELECT COUNT(*) FROM card_requests WHERE department IS NOT NULL;

-- Check assignment records
SELECT COUNT(*) FROM marketing_team_assignments WHERE request_type IN ('meeting', 'card');

-- Check approval workflows initialized
SELECT COUNT(*) FROM approval_workflow WHERE request_type IN ('pest', 'meeting', 'card');
\`\`\`

---

## AUTOMATED TEST SCRIPT (Optional)

Create a test script to automate CRUD operations:

\`\`\`bash
# Run from terminal
npm run test:crud
\`\`\`

This will:
1. Create sample requests for each service
2. Read and verify data
3. Update fields
4. Test permissions
5. Clean up test data

---

**Last Updated:** November 21, 2025
**Status:** Ready for comprehensive testing after running SQL fixes
