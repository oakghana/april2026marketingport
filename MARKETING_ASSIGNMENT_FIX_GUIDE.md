# FIX MARKETING ASSIGNMENT SYSTEM - COMPLETE GUIDE

## Problem
Eric Ansah getting error when trying to assign meeting/card requests:
\`\`\`
Assignment Failed
Could not find a relationship between 'marketing_team_assignments' and 'user_profiles' in the schema cache
\`\`\`

## Root Cause
The `marketing_team_assignments` table is missing foreign key constraints with the **exact names** that Supabase queries expect:
- `marketing_team_assignments_assigned_to_fkey`
- `marketing_team_assignments_assigned_by_fkey`

## Solution - Run This SQL Script

### File: `FIX_MARKETING_ASSIGNMENTS_COMPLETE.sql`

This script will:
1. ✅ Create `marketing_team_assignments` table if it doesn't exist
2. ✅ Drop any existing foreign keys (with wrong names)
3. ✅ Add foreign keys with EXACT names Supabase expects
4. ✅ Create performance indexes
5. ✅ Enable Row Level Security
6. ✅ Add RLS policies for marketing staff
7. ✅ Verify everything is configured correctly

## How to Run

1. Open Supabase SQL Editor
2. Copy and paste the entire `FIX_MARKETING_ASSIGNMENTS_COMPLETE.sql` file
3. Click "Run" (or press Ctrl+Enter)
4. Wait for success message: `✅ MARKETING ASSIGNMENTS FULLY CONFIGURED!`
5. Review the verification output showing:
   - Foreign key constraints
   - Indexes created
   - RLS policies enabled

## What Gets Fixed

### Before (Broken):
\`\`\`sql
-- Foreign keys might not exist or have wrong names
-- Queries using !marketing_team_assignments_assigned_to_fkey fail
\`\`\`

### After (Working):
\`\`\`sql
-- Foreign keys with exact names:
ALTER TABLE marketing_team_assignments
  ADD CONSTRAINT marketing_team_assignments_assigned_to_fkey
    FOREIGN KEY (assigned_to) REFERENCES user_profiles(id);

ALTER TABLE marketing_team_assignments
  ADD CONSTRAINT marketing_team_assignments_assigned_by_fkey
    FOREIGN KEY (assigned_by) REFERENCES user_profiles(id);
\`\`\`

## Testing After Fix

### Test 1: Assign Meeting Request
1. Login as Eric Ansah (eric.ansah@qccgh.com)
2. Go to `/dashboard/marketing/meetings/[any-meeting-id]`
3. Click "Assign" button
4. Select a staff member (e.g., Joshua Koranteng)
5. Click "Assign Request"
6. **Expected:** ✅ Success! "Request assigned to Joshua Koranteng"

### Test 2: View Assignment
1. After assigning, the meeting detail page should show:
   - ✅ "Assigned to: Joshua Koranteng"
   - ✅ Assignment date
   - ✅ "Unassign" button

### Test 3: Assign Card Request
1. Go to `/dashboard/card-requests/[any-card-id]`
2. Click "Assign" button
3. Select staff member
4. Click "Assign Request"
5. **Expected:** ✅ Success!

## Supported Request Types

After this fix, assignments work for:
- ✅ Pest Control Requests
- ✅ Meeting Requests
- ✅ Card Requests
- ✅ Flight Requests (if schema extended)
- ✅ Hotel Requests (if schema extended)
- ✅ Protocol Services (if schema extended)

## Who Can Assign Requests

After running the fix, these roles can assign:
- ✅ Admin
- ✅ Director
- ✅ Marketing Head (at Head Office)
- ✅ Marketing Head Office (role name variation)

The RLS policies ensure:
- Only authorized roles can create/update/delete assignments
- Assigned staff can view their assignments
- Marketing heads can view all assignments in their scope

## Verification Queries

### Check Foreign Keys:
\`\`\`sql
SELECT 
    con.conname as constraint_name,
    a.attname as column_name,
    confrelid::regclass as referenced_table
FROM pg_constraint con
JOIN pg_attribute a ON a.attnum = ANY(con.conkey) AND a.attrelid = con.conrelid
WHERE con.conrelid = 'marketing_team_assignments'::regclass
  AND con.contype = 'f'
  AND con.conname LIKE '%assigned%';
\`\`\`

**Expected Output:**
\`\`\`
constraint_name                                    | column_name  | referenced_table
--------------------------------------------------+--------------+-----------------
marketing_team_assignments_assigned_to_fkey       | assigned_to  | user_profiles
marketing_team_assignments_assigned_by_fkey       | assigned_by  | user_profiles
\`\`\`

### Check Recent Assignments:
\`\`\`sql
SELECT 
    mta.id,
    mta.request_type,
    up_to.full_name as assigned_to_name,
    up_by.full_name as assigned_by_name,
    mta.created_at
FROM marketing_team_assignments mta
LEFT JOIN user_profiles up_to ON mta.assigned_to = up_to.id
LEFT JOIN user_profiles up_by ON mta.assigned_by = up_by.id
ORDER BY mta.created_at DESC
LIMIT 10;
\`\`\`

## Troubleshooting

### Still Getting FK Error?
1. Make sure you ran the COMPLETE script (not just the first one)
2. Check that foreign keys exist with exact names (see verification query above)
3. Restart your Next.js dev server: `npm run dev`
4. Clear browser cache and refresh

### Staff List Not Showing?
- Check that marketing staff have role names: `marketing-staff-ho`, `marketing-regional`, etc.
- Check that locations have type: `head_office` or `head-office`

### Can't Unassign?
- Make sure user is Marketing Head at Head Office
- Check RLS policies are enabled (see verification output)

## Files Modified

1. ✅ `FIX_MARKETING_ASSIGNMENTS_COMPLETE.sql` - **RUN THIS**
2. ✅ No code changes needed - fix is database-only

## Success Indicators

After running the script, you should see:
1. ✅ No foreign key errors in console
2. ✅ Assign dialog opens without errors
3. ✅ Staff list populates correctly
4. ✅ Assignment succeeds with success message
5. ✅ Assignment shows on detail page
6. ✅ Unassign button appears and works

---

**Note:** This fix is backwards compatible. Existing assignments (if any) will continue to work.
