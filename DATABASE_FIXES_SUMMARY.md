# CRITICAL DATABASE FIXES SUMMARY

## Immediate Action Required

Run these SQL scripts in Supabase SQL Editor **IN THIS ORDER**:

### 1. ADD-HOD-APPROVAL-COLUMNS.sql
**Purpose:** Adds HOD approval workflow columns to all request tables
**Tables Affected:** pest_requests, meeting_requests, card_requests
**Columns Added:**
- `hod_approved` (BOOLEAN) - NULL=pending, TRUE=approved, FALSE=rejected
- `hod_approval_date` (TIMESTAMP) - When HOD made decision
- `hod_comments` (TEXT) - HOD's approval/rejection comments

### 2. CREATE-PEST-CONTROL-ESTIMATES-VIEW.sql
**Purpose:** Creates view alias so both table names work
**Tables Affected:** estimates_table
**Fix:** Creates `pest_control_estimates` view pointing to `estimates_table`
**Why:** Many API routes use `pest_control_estimates` but table is named `estimates_table`

---

## Database Schema Issues Found

### Table Name Mismatches
The application has inconsistent table naming. APIs use different names than actual tables:

| API Route Uses | Actual Table Name | Status |
|----------------|-------------------|--------|
| `pest_control_estimates` | `estimates_table` | ✅ VIEW created |
| `user_profiles` | `user_profiles` | ✅ Correct |
| `pest_requests` | `pest_requests` | ✅ Correct |
| `meeting_requests` | `meeting_requests` | ✅ Correct |
| `card_requests` | `card_requests` | ✅ Correct |
| `pest_request_services` | `pest_request_services` | ✅ Correct |
| `departments` | `departments` | ✅ Correct |
| `locations` | `locations` | ✅ Correct |
| `ranks` | `ranks` | ✅ Correct |
| `clients` | `clients` | ✅ Correct |
| `pest_services` | `pest_services` | ✅ Correct |
| `system_settings` | `system_settings` | ⚠️ Verify exists |

### Missing Columns Fixed
- ✅ `pest_requests.hod_approved` - Added by script
- ✅ `pest_requests.hod_approval_date` - Added by script
- ✅ `pest_requests.hod_comments` - Added by script
- ✅ `meeting_requests.hod_approved` - Added by script
- ✅ `meeting_requests.hod_approval_date` - Added by script
- ✅ `meeting_requests.hod_comments` - Added by script
- ✅ `card_requests.hod_approved` - Added by script
- ✅ `card_requests.hod_approval_date` - Added by script
- ✅ `card_requests.hod_comments` - Added by script
- ✅ `user_profiles.location_type` - Actually `locations.type` (JOIN required)
- ✅ `pest_requests.is_from_non_staff` - Added by previous script

---

## Module CRUD Status

### ✅ Working Modules (No Code Changes Required After SQL Scripts)
1. **User Management**
   - User profiles (`user_profiles`)
   - Auth system
   - Role management (`roles`)

2. **Lookup Tables**
   - Departments (`departments`)
   - Locations (`locations`)
   - Ranks (`ranks`)
   - Clients (`clients`)
   - Service Types (`pest_services`)

3. **Request Systems**
   - Pest Requests (`pest_requests`) ✅
   - Meeting Requests (`meeting_requests`) ✅
   - Card Requests (`card_requests`) ✅
   - Flight Requests (`flight_requests`) - check if exists
   - Hotel Requests (`hotel_requests`) - check if exists

### ⚠️ Needs Verification After SQL Scripts
1. **HOD Approvals Module**
   - API: `/api/hod-approvals`
   - Fixed: Location type filtering, profile checks
   - Requires: HOD approval columns (run script first)

2. **Estimates Module**
   - API: `/api/pest-control-estimates`
   - Fixed: Table name (`estimates_table` + view)
   - Requires: VIEW creation (run script first)

3. **Invoices Module**
   - API: `/api/invoices`
   - Uses: `pest_control_estimates` (will work after VIEW)
   - Status: Should work after scripts

4. **Payments Module**
   - API: `/api/payments`
   - Status: Check after estimates work

---

## API Routes Using pest_control_estimates (Fixed by VIEW)
These routes will work once the VIEW is created:

1. `/api/pest-control-estimates` (GET/POST)
2. `/api/pest-control-estimates/[id]` (GET/PATCH/DELETE)
3. `/api/notifications/counts` (3 queries)
4. `/api/pest-requests` (1 query)
5. `/api/regional-hod/pending-estimate-approvals`
6. `/api/regional-hod/approve-estimate/[id]`
7. `/api/invoices/pending`
8. `/api/invoices` (POST)
9. `/api/estimates/[id]/add-jcr`
10. `/api/director-approvals/pending-discount-approvals`
11. `/api/director-approvals/approve-discount/[id]`
12. `/api/director-approvals/approved-discount-approvals`
13. `/api/communications/send-estimate`

---

## Testing Checklist

After running the SQL scripts, test these workflows:

### 1. HOD Approvals ✅
- [ ] HOD can see pending requests
- [ ] HOD can approve/reject pest requests
- [ ] HOD can approve/reject meeting requests
- [ ] HOD can approve/reject card requests
- [ ] Regional vs Head Office filtering works

### 2. Estimates ✅
- [ ] Can view list of estimates
- [ ] Can create new estimate
- [ ] Can edit estimate
- [ ] Can delete estimate
- [ ] Can add JCR number

### 3. Pest Requests ✅
- [ ] Staff can create request
- [ ] Non-staff can create request
- [ ] Can view request details
- [ ] Can edit pending request
- [ ] Services are saved correctly

### 4. Meeting Requests ✅
- [ ] Can create meeting request
- [ ] Can view meeting details
- [ ] Can approve/reject

### 5. Card Requests ✅
- [ ] Can create card request
- [ ] Can view card details
- [ ] Can approve/reject

---

## Known Remaining Issues

### 1. Tables That May Not Exist
Check if these tables exist in your database:
- `flight_requests`
- `hotel_requests`
- `system_settings` (created by previous script)
- `notifications`
- `marketing_meetings`
- `estimate_items`

### 2. Optional Tables for Future
These are referenced but may not be critical:
- `audit_logs`
- `communication_logs`

---

## Script Execution Order

\`\`\`
1. ADD-HOD-APPROVAL-COLUMNS.sql       (Adds hod_approved, etc.)
2. CREATE-PEST-CONTROL-ESTIMATES-VIEW.sql  (Aliases estimates_table)
\`\`\`

**Total Time:** < 1 minute

**After Scripts:**
- Refresh your Next.js app (Ctrl+R in browser)
- All errors should be resolved
- Test each module systematically

---

## Emergency Rollback

If something breaks:

\`\`\`sql
-- Remove HOD columns
ALTER TABLE pest_requests DROP COLUMN IF EXISTS hod_approved;
ALTER TABLE pest_requests DROP COLUMN IF EXISTS hod_approval_date;
ALTER TABLE pest_requests DROP COLUMN IF EXISTS hod_comments;
-- Repeat for meeting_requests and card_requests

-- Remove view
DROP VIEW IF EXISTS pest_control_estimates CASCADE;
\`\`\`

---

## Support

If errors persist after running scripts:
1. Check browser console for specific error messages
2. Check Supabase SQL Editor for script execution results
3. Verify all scripts completed without errors
4. Clear browser cache and refresh
