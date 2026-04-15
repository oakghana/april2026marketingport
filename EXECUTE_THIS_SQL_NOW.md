# 🚨 CRITICAL: Execute SQL Script NOW

## Problem Summary
1. **Missing columns** in `estimates_table`: `is_self_assigned`, `generated_by`, `generated_at`
2. **RLS policies** preventing head office accounts from seeing head office marketing estimates
3. **Location validation** not enforcing that Tema Port marketing assigns to Tema Port members
4. **Approval history** failing with profile validation errors

## Solution
Run the SQL script `FIX_ESTIMATE_SCHEMA_ERRORS.sql` in your Supabase SQL Editor

## Steps to Execute

### 1. Open Supabase Dashboard
- Go to your Supabase project dashboard
- Navigate to **SQL Editor**

### 2. Copy the SQL Script
- Open file: `FIX_ESTIMATE_SCHEMA_ERRORS.sql`
- Copy the entire contents (all 350 lines)

### 3. Paste and Execute
- Paste into Supabase SQL Editor
- Click **Run** button
- Wait for confirmation message: "✅ SCHEMA FIXES APPLIED!"

### 4. Verify Changes
The script will automatically verify:
- New columns added to `estimates_table`
- Permission functions created
- RLS policies updated
- Indexes created for performance

## What This Fixes

### ✅ Estimates Schema
- Adds `is_self_assigned` column (fixes PGRST204 error)
- Adds `generated_by` column for tracking who created estimates
- Adds `generated_at` timestamp

### ✅ Head Office Accounts Access
- Updates RLS policy to allow head office accounts to see ALL head office estimates
- Previously: Head office accounts saw EMPTY list
- Now: Head office accounts see estimates created by head office marketing

### ✅ Location-Based Assignment
- Enforces location matching: Tema Port request → Tema Port marketing member
- Only head office staff can override location restrictions
- Validates assignee location matches client location

### ✅ Profile Validation
- Better error handling for incomplete profiles
- Returns friendly error messages instead of crashes
- Validates role and location assignment before operations

## Expected Outcome

After running this script:

1. **Estimates will generate successfully** - no more "is_self_assigned column not found" errors
2. **Head office accounts will see estimates** - the "Raise Invoice" page will populate with head office estimates
3. **Location assignments will be validated** - Tema Port marketing can only assign to Tema Port members
4. **Approval history will load** - no more profile validation errors

## Test After Execution

1. Generate a new estimate from head office marketing
2. Log in as head office accounts user
3. Navigate to "Raise Invoice" page
4. Confirm the estimate appears in the list

## Next Steps

After executing this SQL script:
1. Clear your browser cache
2. Restart the Next.js dev server
3. Test estimate generation
4. Test estimate visibility in accounts module
