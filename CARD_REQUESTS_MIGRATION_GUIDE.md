# Card Requests SQL Migration Instructions

## Overview
This migration ensures the `card_requests` table has all required columns for the business card request workflow, including the critical `requested_amount` field and HOD approval fields.

## Prerequisites
- Access to Supabase Dashboard
- SQL Editor access
- Backup recommended (optional but good practice)

---

## Step-by-Step Instructions

### Step 1: Open Supabase SQL Editor
1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor** (left sidebar)
3. Click **New Query**

### Step 2: Copy Migration Script
1. Open file: `scripts/fix-card-requests-complete.sql`
2. Copy the entire contents of the file

### Step 3: Execute Migration
1. Paste the script into the SQL Editor
2. Click **Run** button (or press Ctrl+Enter / Cmd+Enter)
3. Wait for execution to complete

### Step 4: Verify Results
The script will output a verification table showing all columns in `card_requests`. Check that the following columns exist:

**Required Columns:**
- ✅ `request_number` (VARCHAR)
- ✅ `card_type` (VARCHAR)
- ✅ `purpose` (TEXT)
- ✅ `requested_amount` (DECIMAL) - **CRITICAL**
- ✅ `requested_by` (UUID)
- ✅ `status` (VARCHAR)
- ✅ `approved_amount` (DECIMAL)
- ✅ `employee_name` (VARCHAR)
- ✅ `job_title` (VARCHAR)
- ✅ `department` (VARCHAR)
- ✅ `quantity` (VARCHAR)
- ✅ `phone` (VARCHAR)
- ✅ `email` (VARCHAR)
- ✅ `urgency` (VARCHAR)
- ✅ `design_notes` (TEXT)
- ✅ `notes` (TEXT)
- ✅ `hod_approved` (BOOLEAN)
- ✅ `hod_approval_date` (TIMESTAMP)
- ✅ `hod_id` (UUID)
- ✅ `hod_comments` (TEXT)
- ✅ `created_at` (TIMESTAMP)
- ✅ `updated_at` (TIMESTAMP)

### Step 5: Check Indexes
Run this query to verify indexes were created:
\`\`\`sql
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'card_requests';
\`\`\`

**Expected Indexes:**
- `idx_card_requests_requested_by`
- `idx_card_requests_status`
- `idx_card_requests_created_at`
- `card_requests_request_number_key` (unique constraint)

---

## What This Migration Does

### 1. Adds Missing Columns
Uses `ADD COLUMN IF NOT EXISTS` to safely add columns without errors if they already exist.

### 2. Sets Default Values
- `requested_amount`: Default 0
- `status`: Default 'pending'
- `hod_approved`: Default FALSE
- `created_at` and `updated_at`: Default CURRENT_TIMESTAMP

### 3. Creates Foreign Key Constraints
- `requested_by` → `user_profiles(id)`
- `hod_id` → `user_profiles(id)`

### 4. Adds Performance Indexes
- Index on `requested_by` for user lookup
- Index on `status` for filtering
- Index on `created_at` for sorting

### 5. Unique Constraint
- `request_number` must be unique

---

## Troubleshooting

### Error: "column already exists"
**Solution**: This is expected and safe. The script uses `IF NOT EXISTS` to prevent errors.

### Error: "constraint already exists"
**Solution**: The script drops existing constraints before recreating them.

### Error: "permission denied"
**Solution**: Ensure you're using a database role with sufficient permissions (typically the `postgres` role).

### Error: "referenced table does not exist"
**Solution**: Ensure `user_profiles` table exists. Run the master setup scripts first if needed.

---

## Verification Queries

### Check All Card Requests
\`\`\`sql
SELECT 
  id,
  request_number,
  employee_name,
  card_type,
  requested_amount,
  status,
  hod_approved,
  created_at
FROM card_requests
ORDER BY created_at DESC
LIMIT 10;
\`\`\`

### Check for Requests with Missing Amount
\`\`\`sql
SELECT COUNT(*) as missing_amount_count
FROM card_requests
WHERE requested_amount IS NULL OR requested_amount = 0;
\`\`\`

### Check Foreign Key Relationships
\`\`\`sql
SELECT 
  cr.id,
  cr.request_number,
  cr.requested_by,
  up.full_name as requester_name,
  cr.hod_id,
  hod.full_name as hod_name
FROM card_requests cr
LEFT JOIN user_profiles up ON up.id = cr.requested_by
LEFT JOIN user_profiles hod ON hod.id = cr.hod_id
LIMIT 10;
\`\`\`

---

## Post-Migration Testing

### Test 1: Create New Card Request
1. Login to the application
2. Navigate to Business Card Requests
3. Create a new request with all fields filled
4. Verify `requested_amount` is saved correctly

### Test 2: Edit Existing Card Request
1. Open an existing card request
2. Click "Edit" button
3. Modify the amount field
4. Save and verify changes persist

### Test 3: HOD Approval Flow
1. Login as HOD
2. Navigate to HOD Approvals
3. Find a card request
4. Approve it
5. Verify `hod_approved`, `hod_approval_date`, and `hod_id` are set

---

## Rollback (If Needed)

If you need to rollback this migration:

**⚠️ WARNING**: This will drop the columns and their data!

\`\`\`sql
-- Only run this if you need to rollback
ALTER TABLE card_requests
DROP COLUMN IF EXISTS requested_amount,
DROP COLUMN IF EXISTS approved_amount,
DROP COLUMN IF EXISTS hod_approved,
DROP COLUMN IF EXISTS hod_approval_date,
DROP COLUMN IF EXISTS hod_id,
DROP COLUMN IF EXISTS hod_comments;

-- Drop indexes
DROP INDEX IF EXISTS idx_card_requests_requested_by;
DROP INDEX IF EXISTS idx_card_requests_status;
DROP INDEX IF EXISTS idx_card_requests_created_at;
\`\`\`

---

## Success Criteria

✅ **Migration Successful If**:
1. All 23 columns exist in `card_requests` table
2. No errors during script execution
3. Verification query returns column list
4. Indexes are created successfully
5. Application can create/edit card requests without errors

---

## Next Steps After Migration

1. ✅ Verify card request creation works
2. ✅ Verify card request edit flow works
3. ✅ Test HOD approval flow
4. ✅ Test PDF generation includes requested_amount
5. ✅ Test workflow routing for card requests

---

## Support

If you encounter any issues:
1. Check Supabase logs for detailed error messages
2. Verify database role permissions
3. Ensure no active connections are locking the table
4. Review the troubleshooting section above

---

## Migration Log

**Date**: November 1, 2025
**Script**: `scripts/fix-card-requests-complete.sql`
**Purpose**: Add missing columns to support full card request workflow
**Status**: Ready to execute
