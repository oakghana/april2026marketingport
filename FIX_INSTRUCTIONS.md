# FIX FOR "chemicals_used column not found" ERROR

## Problem
1. The `chemicals_used` column is missing from `estimates_table`
2. The `is_active` column may be missing from `chemicals` table
3. Only a few chemicals are showing up in the dropdown

## Solution

### Step 1: Run SQL in Supabase SQL Editor

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Click **New Query**
4. Copy and paste the contents of `RUN_THIS_IN_SUPABASE.sql`
5. Click **Run** or press `Ctrl+Enter`

### Step 2: Verify the Fix

After running the SQL, you should see:
- ✅ estimates_table.chemicals_used column EXISTS
- ✅ chemicals.is_active column EXISTS
- Count of total, active, and inactive chemicals
- List of sample chemicals with their status

### Step 3: Restart the Application

1. Stop the running dev server (Ctrl+C in terminal)
2. Restart with: `npm run dev -- --port 3000`
3. Navigate to the estimate generation page
4. All active chemicals should now appear in the dropdown
5. Clicking "Send for Approval" should work without errors

## What the SQL Does

1. **Adds `chemicals_used` column** to `estimates_table` as JSONB array
2. **Adds `is_active` column** to `chemicals` table (defaults to true)
3. **Sets all existing chemicals to active** (so they all show up)
4. **Creates indexes** for better query performance
5. **Verifies the changes** and shows you the results

## If You Still See Errors

If you still see "chemicals_used column not found" after running the SQL:

1. Check Supabase logs for any errors
2. Verify the column was actually created:
   \`\`\`sql
   SELECT column_name FROM information_schema.columns 
   WHERE table_name = 'estimates_table' AND column_name = 'chemicals_used';
   \`\`\`
3. Clear your browser cache and reload the page
4. Restart your Next.js server completely

## Expected Behavior After Fix

✅ All active chemicals appear in the dropdown
✅ You can select multiple chemicals
✅ Clicking "Send for Approval" works without JCR requirement
✅ Estimates save successfully to the database
