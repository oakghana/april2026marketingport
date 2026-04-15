# 🚨 CRITICAL: Execute SQL Migrations in Supabase - 5 November 2025

## Overview
Two critical SQL scripts need to be executed in your Supabase database to enable full functionality of the accounts module and invoice line items.

## ⚠️ Impact if Not Executed
- ❌ Invoice line items will NOT populate when creating invoices
- ❌ Accounts staff cannot see JCR chemical/material details
- ❌ Chemicals dropdown will be empty in estimate creation
- ❌ Invoice generation will fail silently

## 📋 Prerequisites
- Access to Supabase Dashboard
- SQL Editor permissions
- Database: Your project database

## 🔧 Migration Steps

### Step 1: Open Supabase SQL Editor
1. Navigate to your Supabase project
2. Click **SQL Editor** in the left sidebar
3. Click **New query** button

### Step 2: Execute FIX_ESTIMATE_SCHEMA_ERRORS.sql

**Purpose:** Adds the `chemicals_used` JSONB column to `pest_control_estimates` table

**Location:** `c:\27OCT25MARKETINGFINAL\finalmarketingapp27oct25\FIX_ESTIMATE_SCHEMA_ERRORS.sql`

**Instructions:**
1. Open `FIX_ESTIMATE_SCHEMA_ERRORS.sql` in your editor
2. Copy the **ENTIRE** file content
3. Paste into Supabase SQL Editor
4. Click **Run** or press `Ctrl+Enter`
5. Wait for success confirmation

**Expected Output:**
\`\`\`
✅ SCHEMA FIX COMPLETE!
Column added: chemicals_used (jsonb)
Sample data: (shows test data if exists)
CRITICAL: This enables invoice line items population
\`\`\`

**What This Does:**
- Adds `chemicals_used JSONB` column to `pest_control_estimates`
- Creates indexes for performance
- Enables storage of chemical/material line items
- Required for invoice generation

### Step 3: Execute FIX_CHEMICALS_ACCESS_AND_SEED.sql

**Purpose:** Fixes RLS policies for chemicals table and seeds baseline data

**Location:** `c:\27OCT25MARKETINGFINAL\finalmarketingapp27oct25\FIX_CHEMICALS_ACCESS_AND_SEED.sql`

**Instructions:**
1. Open `FIX_CHEMICALS_ACCESS_AND_SEED.sql` in your editor
2. Copy the **ENTIRE** file content (lines 1-118)
3. Paste into Supabase SQL Editor
4. Click **Run** or press `Ctrl+Enter`
5. Wait for success confirmation

**Expected Output:**
\`\`\`
✅ CHEMICALS SETUP COMPLETE!
RLS policies updated to allow all authenticated reads
Total chemicals: 8 (or more if already seeded)
Accounts staff can now fetch chemicals

📋 Sample Chemicals:
- Fipronil 2.5% SC (Insecticide)
- Cypermethrin 10% EC (Insecticide)
- Brodifacoum 0.005% RB (Rodenticide)
...

🎉 ALL FIXES APPLIED!
\`\`\`

**What This Does:**
- Updates RLS policies to allow all authenticated users to read chemicals
- Allows marketing/accounts staff to insert/update chemicals
- Seeds 8 baseline chemicals if table is empty
- Grants necessary permissions

### Step 4: Reload PostgREST Schema Cache

**Critical:** PostgREST caches the database schema. After migrations, you MUST reload it.

**Instructions:**
1. In the same SQL Editor, create a new query
2. Paste this single line:
   \`\`\`sql
   NOTIFY pgrst, 'reload schema';
   \`\`\`
3. Click **Run**
4. Wait for "Success. No rows returned" message

**What This Does:**
- Forces PostgREST to reload the schema
- Ensures API endpoints see the new `chemicals_used` column
- Refreshes all table metadata

### Step 5: Verify Migrations

**Test 1: Chemicals Access**
\`\`\`sql
-- Should return chemicals list
SELECT id, name, category FROM chemicals LIMIT 5;
\`\`\`
Expected: 5 chemicals displayed

**Test 2: Estimate Schema**
\`\`\`sql
-- Should include chemicals_used column
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'pest_control_estimates' 
AND column_name = 'chemicals_used';
\`\`\`
Expected: `chemicals_used | jsonb`

**Test 3: RLS Policies**
\`\`\`sql
-- Should show new policies
SELECT policyname 
FROM pg_policies 
WHERE tablename = 'chemicals';
\`\`\`
Expected: 4 policies listed

## ✅ Post-Migration Testing

### Test Invoice Line Items Population
1. Navigate to **Dashboard > Invoices > Raise Invoice**
2. Select an existing estimate from the dropdown
3. Click on an estimate
4. **Expected Result:** Line items table should populate with chemicals/materials
5. **If Empty:** Check that the estimate has `chemicals_used` data

### Test Chemicals Dropdown
1. Navigate to **Dashboard > Estimates > Create Estimate**
2. Add a line item in the JCR section
3. Click "Add Chemical/Material" dropdown
4. **Expected Result:** Should show 8+ chemicals
5. **If Empty:** Re-run FIX_CHEMICALS_ACCESS_AND_SEED.sql

### Test Accounts Module Access
1. Login as accounts staff
2. Navigate to **Dashboard > Estimates**
3. Click "View" on any estimate
4. Scroll to "JCR Line Items" section
5. **Expected Result:** Should show chemical details with quantities and rates
6. **If Empty:** Check that estimate was created AFTER migration

## 🔍 Troubleshooting

### Issue: "column chemicals_used does not exist"
**Solution:** 
- Re-run FIX_ESTIMATE_SCHEMA_ERRORS.sql
- Execute `NOTIFY pgrst, 'reload schema';`
- Restart your Next.js dev server

### Issue: Chemicals dropdown is empty
**Solution:**
- Re-run FIX_CHEMICALS_ACCESS_AND_SEED.sql
- Check RLS policies are active
- Verify you're logged in as authenticated user

### Issue: Line items still not populating
**Solution:**
1. Check estimate was created AFTER migration (chemicals_used must exist)
2. Verify chemicals_used column has data:
   \`\`\`sql
   SELECT id, estimate_number, chemicals_used 
   FROM pest_control_estimates 
   WHERE chemicals_used IS NOT NULL 
   LIMIT 5;
   \`\`\`
3. Check browser console for API errors

### Issue: RLS policy errors
**Solution:**
- Re-run FIX_CHEMICALS_ACCESS_AND_SEED.sql
- Ensure user is authenticated
- Check user role is in allowed list

## 📊 Migration Impact

### Before Migration
- ❌ Invoice line items: Empty
- ❌ Chemicals dropdown: Empty
- ❌ JCR line items: Not visible
- ❌ Accounts module: Limited functionality

### After Migration
- ✅ Invoice line items: Auto-populate from estimates
- ✅ Chemicals dropdown: 8+ baseline chemicals
- ✅ JCR line items: Full details visible
- ✅ Accounts module: Complete access to estimate data

## 🎯 Success Criteria

Migration is successful when:
1. ✅ Both SQL scripts run without errors
2. ✅ PostgREST schema reloaded successfully
3. ✅ Chemicals dropdown shows 8+ items
4. ✅ Invoice line items populate automatically
5. ✅ JCR line items visible in estimate view (accounts)
6. ✅ No "column does not exist" errors in logs

## 📝 Migration Log

**Date Executed:** _____________  
**Executed By:** _____________  
**FIX_ESTIMATE_SCHEMA_ERRORS.sql:** ☐ Success ☐ Failed  
**FIX_CHEMICALS_ACCESS_AND_SEED.sql:** ☐ Success ☐ Failed  
**Schema Reload (NOTIFY):** ☐ Success ☐ Failed  
**Verification Tests:** ☐ All Passed ☐ Some Failed  

**Notes:**
_____________________________________________________________
_____________________________________________________________
_____________________________________________________________

## 🆘 Need Help?

If migrations fail or issues persist:
1. Check Supabase logs for detailed error messages
2. Verify you have database admin permissions
3. Ensure no other migrations are running concurrently
4. Review the SQL script comments for specific requirements
5. Check that table names match your schema exactly

## 🔗 Related Files
- `FIX_ESTIMATE_SCHEMA_ERRORS.sql` - Schema migration
- `FIX_CHEMICALS_ACCESS_AND_SEED.sql` - RLS and seed data (selected in editor)
- `app/api/pest-control-estimates/[id]/line-items/route.ts` - Line items API
- `app/dashboard/invoices/raise/page.tsx` - Invoice creation page
- `app/dashboard/estimates/view/[id]/page.tsx` - JCR line items view

## ⏭️ Next Steps After Migration
1. Test invoice creation with line items
2. Verify accounts module can view JCR details
3. Create test estimate with chemicals to verify end-to-end flow
4. Monitor Supabase logs for any RLS policy errors
5. Train staff on new line items functionality
