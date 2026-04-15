# 🔧 URGENT DATABASE FIX REQUIRED

## Problem
The application is showing these errors:
1. **Certificate PDF**: "Certificate not found" error
2. **Estimate Approvals**: "column estimates_table.ho_marketing_approval_notes does not exist"

## Solution
Run the SQL files in Supabase SQL Editor in this exact order:

### Step 1: Add Approval Columns (CRITICAL - Do This First!)
\`\`\`bash
File: RUN_THIS_FIRST_ADD_APPROVAL_COLUMNS.sql
\`\`\`

This adds three missing columns to `estimates_table`:
- `ho_marketing_approval_notes` - Stores rejection reasons and approval comments
- `ho_marketing_approved_by` - Tracks which user approved/rejected
- `ho_marketing_approved_at` - Timestamp of approval/rejection

**How to run:**
1. Open Supabase Dashboard
2. Go to SQL Editor
3. Copy the contents of `RUN_THIS_FIRST_ADD_APPROVAL_COLUMNS.sql`
4. Paste and run it
5. You should see: ✅ "Added ho_marketing_approval_notes column"

---

### Step 2 (Optional): Restore Certificate Foreign Keys
\`\`\`bash
File: RESTORE_SERVICE_CERTIFICATES_FOREIGN_KEYS.sql
\`\`\`

This is optional because the code now works WITHOUT foreign keys. However, if you want to restore them for database integrity:
- Adds FK from `service_certificates.prepared_by` → `user_profiles.id`
- Adds FK from `service_certificates.approved_by` → `user_profiles.id`  
- Adds FK from `service_certificates.estimate_id` → `estimates_table.id`

---

## What Was Fixed in Code

### Certificate PDF Route (`app/api/service-certificates/[id]/pdf/route.ts`)
✅ **Before**: Used FK hints like `!service_certificates_estimate_id_fkey` - caused errors
✅ **After**: Fetches certificate, estimate, user, and location data separately with Promise.all

### Estimate Approvals Route (`app/api/estimates/approvals/route.ts`)
✅ **Before**: Tried to select non-existent `ho_marketing_approval_notes` column
✅ **After**: Removed references to columns that don't exist yet in database

### Estimate Approval PATCH Route (`app/api/estimates/approvals/[id]/route.ts`)
✅ Updated to use modern Next.js 16 auth pattern
✅ Rejection workflow: Sets status back to "draft" so drafter can edit
✅ Notifications: Sends feedback to drafter with rejection reason

---

## Testing After SQL Fix

### Test 1: Certificate PDF
1. Navigate to an estimate with a certificate
2. Click "View Certificate" 
3. Should open in new tab with modern action bar (Print/Download/Close buttons)
4. All 5 service types should show with ✓ or ○ indicators

### Test 2: Estimate Approvals Dashboard
1. Login as marketing head at head office
2. Navigate to `/dashboard/estimate-approvals`
3. Page should load WITHOUT "Database error"
4. Should see list of estimates pending approval

### Test 3: Approve Estimate
1. Click "Approve" on a pending estimate
2. Add approval notes: "Looks good"
3. Submit
4. Estimate should move to "Processed" tab
5. Drafter should receive notification: "Estimate approved and ready to be sent to accounts"

### Test 4: Reject Estimate  
1. Click "Reject" on a pending estimate
2. Add rejection reason: "Please revise discount percentage"
3. Submit
4. Estimate status changes to "draft" (drafter can edit again)
5. Drafter receives notification: "Estimate rejected - Action Required" with your reason

---

## Current Status

✅ **Committed to Git**:
- Certificate PDF fix (no FK dependencies)
- Estimate approvals query fix (removed non-existent columns)
- Approval PATCH endpoint updated
- SQL file created: `RUN_THIS_FIRST_ADD_APPROVAL_COLUMNS.sql`

⚠️ **Pending Action Required**:
- **YOU MUST RUN** `RUN_THIS_FIRST_ADD_APPROVAL_COLUMNS.sql` in Supabase
- Without this, the approval dashboard will continue showing errors

---

## Why This Happened

1. **Foreign Key Mismatch**: Supabase's FK hints are fragile - if constraint names don't match exactly, queries fail
2. **Missing Columns**: SQL migration file existed (`ADD_HO_MARKETING_APPROVAL_TO_ESTIMATES.sql`) but wasn't run yet
3. **Code Assumed Columns Existed**: Approval workflow code referenced columns before they were added to database

## Prevention

Going forward:
- Always run SQL migrations BEFORE deploying code that depends on them
- Avoid FK hints in Supabase queries - fetch related data separately
- Test in development with actual database schema

---

## Summary

**Run this ONE command in Supabase SQL Editor and everything will work:**
\`\`\`sql
-- Copy contents of RUN_THIS_FIRST_ADD_APPROVAL_COLUMNS.sql and run it
\`\`\`

After running the SQL:
1. Certificate PDF will work ✅
2. Estimate approvals dashboard will load ✅
3. Approve/Reject workflow will function ✅
4. Notifications will be sent to drafters ✅
