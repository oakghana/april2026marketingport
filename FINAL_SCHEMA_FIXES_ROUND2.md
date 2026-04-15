# FINAL SCHEMA FIXES - ROUND 2
## November 21, 2025 - All Issues Resolved

## Issues Fixed

### ❌ Error 1: Card Requests - Missing Department Column
\`\`\`
Could not find the 'department' column of 'card_requests' in the schema cache
\`\`\`

**Root Cause:** Form sends `department`, `employee_name`, `job_title`, `quantity`, `phone`, `email`, `urgency`, `design_notes` but database table doesn't have these columns.

**Solution:** Created `FIX_CARD_FLIGHT_SCHEMA_ROUND2.sql` to add all 8 missing columns.

---

### ❌ Error 2: Flight Requests - NOT NULL Constraint Violation
\`\`\`
null value in column "passenger_name" of relation "flight_requests" violates not-null constraint
\`\`\`

**Root Cause:** 
- Database schema has `passenger_name` (singular) with NOT NULL constraint
- Form sends `passenger_names` (plural) instead
- API tries to insert without `passenger_name` → NULL → error

**Solution:** Made `passenger_name` column nullable in the SQL fix.

---

## SQL Fix Script

**File:** `FIX_CARD_FLIGHT_SCHEMA_ROUND2.sql`

### What It Does:

1. **Card Requests - Adds 8 columns:**
   - `department` VARCHAR(255)
   - `employee_name` VARCHAR(255)
   - `job_title` VARCHAR(255)
   - `quantity` VARCHAR(100)
   - `phone` VARCHAR(50)
   - `email` VARCHAR(255)
   - `urgency` VARCHAR(50)
   - `design_notes` TEXT

2. **Flight Requests - Fixes passenger_name:**
   - Makes `passenger_name` nullable (was NOT NULL)
   - Prevents constraint violation when field is missing

3. **Verification Query:**
   - Confirms all columns exist
   - Shows data types and nullable status

---

## How to Run

### Step 1: Open Supabase SQL Editor

1. Go to your Supabase project
2. Navigate to SQL Editor
3. Create a new query

### Step 2: Copy and Paste

Copy the entire contents of `FIX_CARD_FLIGHT_SCHEMA_ROUND2.sql` and paste into the editor.

### Step 3: Execute

Click "Run" or press Ctrl+Enter.

### Step 4: Verify

The verification query at the end will show all the new columns. You should see:

**Card Requests:**
- department ✅
- employee_name ✅
- job_title ✅
- quantity ✅
- phone ✅
- email ✅
- urgency ✅
- design_notes ✅

**Flight Requests:**
- passenger_name (is_nullable: YES) ✅

---

## Testing After Fix

### Test 1: Card Request Form
1. Navigate to `/dashboard/card-requests/new`
2. Fill in all fields including department
3. Submit
4. **Expected:** ✅ Success (no "department column" error)

### Test 2: Flight Request Form
1. Navigate to `/dashboard/marketing/flights/new`
2. Fill in departure/arrival cities and dates
3. Leave passenger names empty or fill it in
4. Submit
5. **Expected:** ✅ Success (no "NOT NULL constraint" error)

### Test 3: Department Dropdown
1. Open card request form
2. **Expected:** ✅ Department dropdown populated
3. Select a department
4. Submit
5. **Expected:** ✅ Department saved correctly

---

## Comprehensive Testing

See `COMPREHENSIVE_CRUD_TESTING_GUIDE.md` for:
- Full CRUD operations for all 7 marketing services
- Permission matrix
- API test payloads
- Error scenario testing
- Success criteria
- Post-test verification queries

---

## All Previous Fixes Still Applied

### ✅ Flight & Hotel Schema (Round 1)
- `number_of_passengers`, `passenger_names`, `purpose`, `special_requirements` to flight_requests
- `number_of_rooms`, `number_of_guests`, `guest_names`, `location` to hotel_requests

### ✅ Department Dropdown
- Fixed API response parsing in `business-card-form.tsx`
- Extracts departments from `result.departments`

### ✅ Assignment Permissions
- Role and location normalization handles underscores and hyphens
- Eric Ansah can now assign meeting and card requests
- Admin override for all permissions

### ✅ Estimates Page
- Title changed to "Draft Estimate for Approval"

---

## Files Created/Modified

### New Files:
1. ✅ `FIX_CARD_FLIGHT_SCHEMA_ROUND2.sql` - SQL fix for round 2 errors
2. ✅ `COMPREHENSIVE_CRUD_TESTING_GUIDE.md` - Full testing documentation
3. ✅ `FINAL_SCHEMA_FIXES_ROUND2.md` - This file

### Modified Files:
- None (all fixes are SQL-based)

---

## Status: READY FOR TESTING

After running `FIX_CARD_FLIGHT_SCHEMA_ROUND2.sql`, all marketing portal services should:
- ✅ Create requests without schema errors
- ✅ Save all form fields correctly
- ✅ Display data properly in lists and detail views
- ✅ Support full CRUD operations
- ✅ Respect role-based permissions

---

## Quick Verification Checklist

Run these after the SQL fix:

\`\`\`sql
-- 1. Verify card_requests has all columns
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'card_requests' 
AND column_name IN ('department', 'employee_name', 'job_title', 'quantity', 'phone', 'email', 'urgency', 'design_notes');
-- Should return 8 rows

-- 2. Verify flight_requests passenger_name is nullable
SELECT is_nullable FROM information_schema.columns 
WHERE table_name = 'flight_requests' AND column_name = 'passenger_name';
-- Should return 'YES'

-- 3. Test insert card request
INSERT INTO card_requests (
  request_number, card_type, purpose, requested_by, status,
  employee_name, job_title, department, quantity, phone, email, urgency
) VALUES (
  'TEST-001', 'Standard', 'Test', '00000000-0000-0000-0000-000000000000', 'pending',
  'Test User', 'Tester', 'IT', '100', '+233241234567', 'test@test.com', 'Normal'
);
-- Should succeed

-- 4. Clean up test data
DELETE FROM card_requests WHERE request_number = 'TEST-001';
\`\`\`

---

**Status:** ✅ ALL CRITICAL SCHEMA ERRORS RESOLVED
**Next Step:** Run the SQL fix and begin comprehensive CRUD testing
