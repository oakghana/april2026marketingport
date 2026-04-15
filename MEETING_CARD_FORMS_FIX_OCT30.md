# Meeting and Card Request Forms Fix - October 30, 2025

## Issues Fixed

### 1. Meeting Request Form - Schema Mismatch Error
**Error**: "Could not find the 'attendees' column of 'meeting_requests' in the schema cache"

**Root Cause**: 
- Form was trying to send `attendees` as an array, but database had wrong type
- Many form fields didn't exist in database (location_id, meeting_type_id, duration_hours, etc.)
- Edit mode API endpoint didn't exist (`/api/marketing/meetings/[id]`)

### 2. Missing API Endpoints
**Issue**: Edit functionality had no backend support

## Changes Made

### 1. Database Schema Migration
**File**: `scripts/30-meeting-requests-schema-update.sql`

**Added Fields**:
- `location_id` INTEGER (references locations table)
- `custom_location` VARCHAR(255) (for non-standard locations)
- `meeting_type_id` INTEGER (references meeting_types table)
- `custom_meeting_type` VARCHAR(100) (for custom meeting types)
- `duration_hours` DECIMAL(4,2) (meeting duration)
- `attendee_count` INTEGER (estimated number of attendees)
- `estimated_cost` DECIMAL(10,2) (estimated meeting cost)
- `agenda` TEXT (meeting agenda)
- `special_requirements` TEXT (special requirements)
- `department_id` INTEGER (for HOD approval workflow)
- `hod_id` UUID (HOD who needs to approve)
- `hod_approved` BOOLEAN (HOD approval status)
- `hod_approval_date` TIMESTAMPTZ (when HOD approved)
- `hod_comments` TEXT (HOD's comments)
- `marketing_approved` BOOLEAN (marketing approval status)
- `marketing_approval_date` TIMESTAMPTZ (marketing approval date)
- `assigned_to` UUID (assigned marketing team member)
- `assigned_at` TIMESTAMPTZ (assignment date)
- `assignment_notes` TEXT (assignment notes)

**Field Updates**:
- `meeting_date`: Changed from DATE/TIME to TIMESTAMPTZ (handles both date and time)
- `attendees`: Changed from TEXT to TEXT[] (proper array type)
- Removed `meeting_time` column (merged into meeting_date)

**Indexes Created**:
- idx_meeting_requests_location_id
- idx_meeting_requests_meeting_type_id
- idx_meeting_requests_department_id
- idx_meeting_requests_hod_id
- idx_meeting_requests_hod_approved
- idx_meeting_requests_assigned_to
- idx_meeting_requests_meeting_date

### 2. API Endpoint Created
**File**: `app/api/marketing/meetings/[id]/route.ts`

**Endpoints**:
- `GET /api/marketing/meetings/[id]` - Fetch single meeting request
- `PATCH /api/marketing/meetings/[id]` - Update meeting request
- `DELETE /api/marketing/meetings/[id]` - Delete meeting request (optional)

**Features**:
- Fetches complete meeting data with joins (requester, location, meeting type)
- Updates meeting request with proper field filtering
- Auto-updates `updated_at` timestamp
- Error handling with detailed logging

### 3. Meeting Form Component
**File**: `components/requests/meeting-form.tsx`

**Payload Construction (Create Mode)**:
\`\`\`typescript
{
  request_number: "MTG-20251030123456-001",
  title: "Meeting Title",
  description: "Full description with all details",
  meeting_date: "2025-10-30T14:00:00Z", // ISO timestamp
  requested_by: "user-uuid",
  
  // Location
  location_id: 1 or null,
  custom_location: "Custom Location" or null,
  location: "Location Name", // backward compatibility
  
  // Meeting Type
  meeting_type_id: 2 or null,
  custom_meeting_type: "Custom Type" or null,
  
  // Duration
  duration_hours: 1.5,
  
  // Attendees
  attendees: ["John Doe", "Jane Smith"], // array
  attendee_count: 10,
  
  // Additional
  estimated_cost: 500.00,
  agenda: "Meeting agenda text",
  special_requirements: "Special requirements text",
  status: "pending"
}
\`\`\`

**Payload Construction (Edit Mode)**:
- Same structure but without `request_number` and `status`
- Only updates provided fields
- Preserves existing data not in the form

**Data Loading (Edit Mode)**:
- Fetches meeting from `/api/marketing/meetings/[id]`
- Converts meeting_date (TIMESTAMPTZ) to separate date and time fields
- Converts attendees array to newline-separated string
- Handles both database IDs and custom values
- Pre-selects dropdown values or populates custom fields

**Permission Check**:
- Admin, marketing-head, marketing-head-office, director: Can edit any meeting
- Other users: Can only edit their own meetings

## How to Use

### Step 1: Run Database Migration
\`\`\`sql
-- Execute in Supabase SQL Editor
-- Copy and paste: scripts/30-meeting-requests-schema-update.sql
\`\`\`

This will:
- Add all missing columns
- Convert existing data types
- Create necessary indexes
- Show verification output

### Step 2: Verify Migration
\`\`\`sql
-- Check table structure
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'meeting_requests'
ORDER BY ordinal_position;

-- Should see all new fields listed
\`\`\`

### Step 3: Test Create Function
1. Navigate to: `/dashboard/marketing/meetings/new`
2. Fill in meeting details:
   - Meeting Title (required)
   - Meeting Type (dropdown or custom)
   - Location (dropdown or custom)
   - Date and Time
   - Attendee names (one per line)
   - Estimated attendee count
   - Duration
   - Estimated cost
   - Agenda
   - Special requirements
3. Click "Submit Request"
4. Should see success toast and redirect to meetings list

### Step 4: Test Edit Function
1. Navigate to meetings list: `/dashboard/marketing/meetings`
2. Click "Edit" on any meeting
3. Form should pre-populate with existing data
4. Modify any fields
5. Click "Update Meeting"
6. Should see success toast and redirect

### Step 5: Verify Data in Database
\`\`\`sql
-- Check created meeting
SELECT 
  id,
  request_number,
  title,
  meeting_date,
  location_id,
  custom_location,
  meeting_type_id,
  custom_meeting_type,
  duration_hours,
  attendees, -- should be array
  attendee_count,
  estimated_cost,
  status
FROM meeting_requests
ORDER BY created_at DESC
LIMIT 5;
\`\`\`

## Form Behavior

### Location Selection
- **Dropdown Mode**: Select from existing locations → `location_id` populated
- **Custom Mode**: Enter custom location → `custom_location` populated
- Both modes also set `location` field for backward compatibility

### Meeting Type Selection
- **Dropdown Mode**: Select from meeting types → `meeting_type_id` populated
- **Custom Mode**: Enter custom type → `custom_meeting_type` populated

### Duration Selection
- **Preset**: Select 0.5, 1, 1.5, 2, or 3 hours → `duration_hours` = selected value
- **Custom**: Enter any decimal value → `duration_hours` = entered value

### Attendees Handling
- **Input**: Comma or newline-separated names
- **Storage**: TEXT[] array in database
- **Display (Edit)**: One name per line

## API Response Format

### GET /api/marketing/meetings/[id]
\`\`\`json
{
  "success": true,
  "data": {
    "id": "uuid",
    "request_number": "MTG-20251030123456-001",
    "title": "Meeting Title",
    "description": "...",
    "meeting_date": "2025-10-30T14:00:00Z",
    "location_id": 1,
    "custom_location": null,
    "location": "Head Office",
    "meeting_type_id": 2,
    "custom_meeting_type": null,
    "duration_hours": 1.5,
    "attendees": ["John Doe", "Jane Smith"],
    "attendee_count": 10,
    "estimated_cost": 500.00,
    "agenda": "...",
    "special_requirements": "...",
    "status": "pending",
    "requested_by": "uuid",
    "created_at": "...",
    "updated_at": "...",
    "requester": {
      "full_name": "John Doe",
      "email": "john@example.com",
      "staff_number": "12345"
    },
    "location_data": {
      "id": 1,
      "name": "Head Office",
      "region": "Greater Accra"
    },
    "meeting_type_data": {
      "id": 2,
      "name": "Strategy Session"
    }
  }
}
\`\`\`

### PATCH /api/marketing/meetings/[id]
\`\`\`json
{
  "success": true,
  "data": {
    // Updated meeting object
  }
}
\`\`\`

## Error Handling

### Common Errors

**1. "Could not find the 'attendees' column"**
- **Cause**: Migration not run
- **Fix**: Execute `scripts/30-meeting-requests-schema-update.sql`

**2. "Failed to update meeting"**
- **Cause**: Invalid field types or constraints
- **Fix**: Check payload matches schema (integers for IDs, proper date format)

**3. "Access Denied"**
- **Cause**: User trying to edit someone else's meeting
- **Fix**: Only admins and marketing heads can edit others' meetings

**4. "Meeting not found"**
- **Cause**: Invalid meeting ID
- **Fix**: Check URL and ensure meeting exists

## Testing Checklist

### Create Mode
- [ ] Form renders without errors
- [ ] All dropdowns populate
- [ ] Can select location from dropdown
- [ ] Can enter custom location
- [ ] Can select meeting type from dropdown
- [ ] Can enter custom meeting type
- [ ] Can select preset duration
- [ ] Can enter custom duration
- [ ] Date/time pickers work
- [ ] Can enter attendee names (comma/newline separated)
- [ ] Form submits successfully
- [ ] Success toast appears
- [ ] Redirects to meetings list
- [ ] Data appears in database correctly

### Edit Mode
- [ ] Form loads existing meeting data
- [ ] All fields pre-populate correctly
- [ ] Dropdowns show selected values
- [ ] Custom values show in text fields
- [ ] Date and time display correctly
- [ ] Attendees display one per line
- [ ] Can modify any field
- [ ] Changes save successfully
- [ ] Success toast appears
- [ ] Redirects to meetings list
- [ ] Updates appear in database

### Permissions
- [ ] Staff can create their own meetings
- [ ] Staff can edit only their own meetings
- [ ] Marketing heads can edit any meeting
- [ ] Admins can edit any meeting
- [ ] Access denied message appears for unauthorized edits

## Files Modified

1. **NEW**: `scripts/30-meeting-requests-schema-update.sql` - Database migration
2. **NEW**: `app/api/marketing/meetings/[id]/route.ts` - API endpoint for edit
3. **UPDATED**: `components/requests/meeting-form.tsx` - Form component
   - Updated payload construction
   - Fixed data loading in edit mode
   - Proper field type handling

## Related Files

- `app/api/meeting-requests/route.ts` - Create endpoint (POST)
- `app/dashboard/marketing/meetings/page.tsx` - Meetings list
- `app/dashboard/marketing/meetings/[id]/edit/page.tsx` - Edit page wrapper
- `app/api/lookup/locations/route.ts` - Locations dropdown
- `app/api/lookup/meeting-types/route.ts` - Meeting types dropdown

---

**Status**: ✅ All fixes complete, ready for testing
**Next**: Run database migration and test both create and edit functions
