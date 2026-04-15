# Complete Schema Errors - All Fixes

## Critical Schema Mismatches Found

### 1. **meeting_requests** - Missing `locations` relationship
**Error:** `Could not find a relationship between 'meeting_requests' and 'locations'`
**File:** `app/api/marketing/meetings/[id]/route.ts` line 22
**Fix:** Remove `locations` relationship - meeting_requests doesn't have location_id

### 2. **card_requests** - Missing `department` column
**Error:** `Could not find the 'department' column of 'card_requests'`
**File:** `components/requests/business-card-form.tsx` line 114
**Fix:** card_requests table doesn't have a department column directly

### 3. **user_profiles.role_name** - Column doesn't exist
**Files with this error:**
- `app/api/pest-requests/route.ts` line 199
- `app/api/meeting-requests/route.ts` line 86
- `app/api/card-requests/route.ts` line 75

**Fix:** Use JOIN with `roles` table to get role name

---

## Actual Table Schemas (FROM WORKING QUERIES)

### user_profiles
- id
- email
- full_name
- staff_number
- phone
- **role_id** (FK to roles.id) - NOT role_name!
- department_id (FK to departments.id)
- location_id (FK to locations.id)
- is_active
- hod_id
- marketing_manager_id
- created_at
- updated_at

### meeting_requests
- id
- title
- description
- meeting_date
- meeting_time
- venue
- requested_by (FK to user_profiles.id)
- **NO location_id** - doesn't have location relationship!
- meeting_type_id (FK to meeting_types.id)
- department_id (FK to departments.id)
- rank_id (FK to ranks.id)
- status
- hod_approved
- hod_approval_date
- hod_comments
- created_at
- updated_at

### card_requests
- id
- requested_by (FK to user_profiles.id)
- full_name
- job_title
- email
- phone
- **NO department column** - requester's department is in user_profiles!
- quantity
- status
- hod_approved
- hod_approval_date
- hod_comments
- created_at
- updated_at

---

## All Files Requiring Fixes

1. ✅ **app/api/lookup/hods/route.ts** - FIXED (uses role_id with JOIN)
2. ✅ **app/api/pest-requests/route.ts** line 199-203 - FIXED (uses roles JOIN)
3. ✅ **app/api/meeting-requests/route.ts** line 86-90 - FIXED (uses roles JOIN)
4. ✅ **app/api/card-requests/route.ts** line 75-79 - FIXED (uses roles JOIN)
5. ✅ **app/api/marketing/meetings/[id]/route.ts** line 22-26 - FIXED (removed locations relationship)
6. ✅ **app/api/card-requests/route.ts** POST - FIXED (validates columns, stores extra fields in notes as JSON)

---

## ✅ ALL FIXES COMPLETE

### Summary of Changes:

1. **user_profiles.role_name** (3 files)
   - Changed from `.select("role_name")` to `.select("role_id, roles!inner(name)")`
   - Changed from `requesterProfile?.role_name === "hod"` to `(requesterProfile?.roles as any)?.name === "hod"`

2. **meeting_requests.locations** (1 file)
   - Removed `location_data:locations(id, name, region)` from SELECT query
   - meeting_requests table has NO location relationship

3. **card_requests.department** (1 file)
   - Filtered POST body to only include valid columns
   - Stored extra fields (employee_name, job_title, department, quantity, phone, email, urgency, design_notes) in `notes` column as JSON

### Next Steps:
1. Run SQL scripts: ADD-HOD-APPROVAL-COLUMNS.sql, ADD-ALL-MISSING-PEST-REQUEST-COLUMNS.sql
2. Restart dev server
3. Test all modules
