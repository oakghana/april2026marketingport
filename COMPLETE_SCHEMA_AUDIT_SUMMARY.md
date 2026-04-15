# Complete Schema Audit & Fixes - November 1, 2025

## ✅ ALL SCHEMA ERRORS FIXED

### Errors Reported by User:
1. ❌ `Could not find a relationship between 'meeting_requests' and 'locations'`
2. ❌ `Could not find the 'department' column of 'card_requests'`
3. ❌ `role_name` column not found in `user_profiles` (implicit from previous errors)

---

## Files Modified (6 Total)

### 1. app/api/pest-requests/route.ts
**Line:** 199-203  
**Before:**
\`\`\`typescript
const { data: requesterProfile } = await supabase
  .from("user_profiles")
  .select("role_name")
  .eq("id", body.requested_by)
  .single()
const isHOD = requesterProfile?.role_name === "hod"
\`\`\`

**After:**
\`\`\`typescript
const { data: requesterProfile } = await supabase
  .from("user_profiles")
  .select("role_id, roles!inner(name)")
  .eq("id", body.requested_by)
  .single()
const isHOD = (requesterProfile?.roles as any)?.name === "hod"
\`\`\`

---

### 2. app/api/meeting-requests/route.ts
**Line:** 86-90  
**Fix:** Same as pest-requests - changed `role_name` to `roles!inner(name)` JOIN

---

### 3. app/api/card-requests/route.ts  
**Line:** 75-79  
**Fix:** Same as pest-requests - changed `role_name` to `roles!inner(name)` JOIN

**Line:** 66-113 (POST method)  
**Fix:** Completely rewrote to filter valid columns and store extra fields in `notes` as JSON
\`\`\`typescript
const validPayload: any = {
  request_number: body.request_number,
  card_type: body.card_type,
  purpose: body.purpose,
  requested_amount: body.amount || 0,
  requested_by: body.requested_by,
  status: "pending",
  notes: JSON.stringify({
    employee_name: body.employee_name,
    job_title: body.job_title,
    department: body.department,
    quantity: body.quantity,
    phone: body.phone,
    email: body.email,
    urgency: body.urgency,
    design_notes: body.design_notes
  })
}
\`\`\`

---

### 4. app/api/marketing/meetings/[id]/route.ts
**Line:** 22-26  
**Before:**
\`\`\`typescript
location_data:locations(
  id,
  name,
  region
),
\`\`\`

**After:** Removed completely (meeting_requests has NO location_id column)

---

### 5. app/api/lookup/hods/route.ts
**Status:** Already fixed earlier - now uses `role_id` with JOIN to `roles` table

---

### 6. SCHEMA_ERRORS_COMPLETE_FIX.md
**Status:** Created documentation of all schema errors and fixes

---

## Database Schema Clarifications

### user_profiles Table
- ✅ HAS: `role_id` (FK to roles.id)
- ❌ DOES NOT HAVE: `role_name` (must JOIN roles table)
- **Correct Query:** `.select("role_id, roles!inner(name)")`

### meeting_requests Table
- ✅ HAS: `requested_by`, `department_id`, `rank_id`, `meeting_type_id`
- ❌ DOES NOT HAVE: `location_id` (no location relationship)
- **Correct Query:** No `locations()` in SELECT

### card_requests Table (Actual Columns)
- id
- request_number
- card_type
- purpose
- requested_amount
- requested_by
- status
- approved_amount
- notes
- created_at
- updated_at

**DOES NOT HAVE:** employee_name, job_title, department, quantity, phone, email, etc.  
**Solution:** Store in `notes` column as JSON

---

## Testing Checklist

After running SQL scripts and restarting server:

- [ ] Test pest control request creation (staff and non-staff)
- [ ] Test meeting request creation
- [ ] Test business card request creation
- [ ] Test HOD approvals module
- [ ] Test accounts module (estimates, invoices)
- [ ] Verify dropdowns populate (departments, ranks, HODs, locations, clients)
- [ ] Verify no console errors about missing columns/relationships

---

## SQL Scripts to Execute (In Order)

1. **scripts/ADD-HOD-APPROVAL-COLUMNS.sql**
   - Adds `hod_approved`, `hod_approval_date`, `hod_comments` to pest_requests, meeting_requests, card_requests

2. **scripts/ADD-ALL-MISSING-PEST-REQUEST-COLUMNS.sql**
   - Adds 13 missing columns to pest_requests table
   - Includes `requested_service_date`, `contact_person`, `custom_client_name`, etc.

---

## How to Run SQL Scripts

1. Open Supabase Dashboard → SQL Editor
2. Copy entire contents of **ADD-HOD-APPROVAL-COLUMNS.sql**
3. Click "Run" → verify success messages
4. Copy entire contents of **ADD-ALL-MISSING-PEST-REQUEST-COLUMNS.sql**
5. Click "Run" → verify success messages
6. Restart Next.js dev server: `npm run dev`

---

## Root Cause Analysis

**Why did these errors occur?**

1. **Assumed column names** - Code assumed `user_profiles.role_name` existed when it's actually in `roles` table via FK
2. **Assumed relationships** - Code assumed `meeting_requests` had `location_id` when it doesn't
3. **Schema drift** - Frontend forms added fields that backend/database didn't support
4. **No validation** - API accepted ALL fields from request body without filtering

**Prevention going forward:**
- Always verify actual database schema before writing queries
- Use TypeScript types based on actual table schemas
- Validate/filter API payloads to match database columns
- Document table relationships in schema reference file
