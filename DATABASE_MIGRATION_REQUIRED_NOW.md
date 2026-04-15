# 🚨 URGENT: Database Migration Required

## Current Status
Your application is experiencing runtime errors because database schema changes have not been applied yet. All code changes are complete and ready.

## Errors Being Fixed
1. ❌ `42703: column estimates_table.chemicals_used does not exist`
2. ❌ `42501: permission denied for table invoices` (payment summary)
3. ❌ `42725: function name "assign_pest_request_by_location" is not unique`
4. ❌ `42846: cannot cast type integer to uuid` (RLS policy)

## ✅ What's Already Fixed in Code
- Payment summary API now uses admin client with regional filtering
- Accounts dashboard API simplified with reliable role/location queries
- Marketing "Start Work" routes to auto-populate estimate generation
- Estimates list shows "Estimate Generated" (not "Invoice Generated")
- All TypeScript compilation errors resolved

## 🎯 Required Actions (In Order)

### Step 1: Run the Main Migration SQL

1. **Open Supabase Dashboard**
   - Go to: https://supabase.com/dashboard/project/YOUR_PROJECT/editor

2. **Open SQL Editor**
   - Click "SQL Editor" in left sidebar
   - Click "New Query"

3. **Copy and Execute**
   - Open file: `FIX_ESTIMATE_SCHEMA_ERRORS.sql` (in project root)
   - Copy the entire contents
   - Paste into SQL Editor
   - Click "Run" or press Ctrl+Enter

4. **Verify Success**
   - You should see green checkmarks ✅ and success messages
   - Look for: "ALL FIXES COMPLETED!" at the end
   - Check verification queries show new columns exist

**What This Does:**
- ✅ Adds `estimates_table.chemicals_used` JSONB column
- ✅ Adds `invoices.line_items` and `invoices.extra` JSONB columns
- ✅ Drops duplicate function overloads (fixes 42725)
- ✅ Creates `can_generate_estimate(UUID, UUID)` function
- ✅ Creates `can_generate_estimate_any(TEXT, UUID)` wrapper (fixes 42846)
- ✅ **NEW: Regional marketing staff can work on ANY request in their location (no assignment needed)**
- ✅ Updates RLS policies to use TEXT wrapper
- ✅ Opens chemicals table for authenticated reads (accounts access)
- ✅ Grants execute permissions on all functions

### Step 2: Restart PostgREST Cache

**Option A: Via Supabase Dashboard**
1. Go to Settings → API
2. Click "Restart API" or "Reload schema cache"
3. Wait 10-15 seconds

**Option B: Via SQL (if Option A not available)**
\`\`\`sql
NOTIFY pgrst, 'reload schema';
\`\`\`

**Why:** Makes new columns and functions visible to PostgREST immediately.

### Step 3: Seed Chemicals Data

1. **Open SQL Editor** (same as Step 1)
2. **Copy and Execute**
   - Open file: `scripts/SEED_CHEMICALS.sql`
   - Copy entire contents
   - Paste into SQL Editor
   - Click "Run"

3. **Verify Success**
   - Should see: "Seeded chemicals count" with total > 0
   - Safe to run multiple times (uses WHERE NOT EXISTS)

**What This Does:**
- ✅ Adds 5 baseline chemicals (Fipronil, Cypermethrin, Brodifacoum, Aluminium Phosphide, Sodium Hypochlorite)
- ✅ Only inserts if not already present
- ✅ Enables chemicals dropdown in estimate generation

### Step 4: Verify Application

1. **Restart Dev Server** (if running locally)
   \`\`\`powershell
   # Stop current server (Ctrl+C)
   npm run dev
   \`\`\`

2. **Test Key Endpoints**
   - ✅ `/api/chemicals` → Should return 200 with chemical list
   - ✅ `/api/payment-summary` → Should return 200 with invoices
   - ✅ `/api/pest-control-estimates` → Should return 200 (no longer 42703)
   - ✅ `/dashboard/estimates/generate` → Should auto-populate line items
   - ✅ `/dashboard/invoices/raise` → Should show "Pending Estimates"
   - ✅ Accounts dashboard → Should show real metrics (not "Failed to load")

3. **Test User Flows**
   - **Marketing**: "Start Work" → auto-populate estimate → save/send
   - **Accounts**: View chemicals, payment summary, pending estimates
   - **All users**: JCR numbers visible, estimates show correct status

## 🔍 Verification Queries (Optional)

Run these in SQL Editor to confirm schema changes:

\`\`\`sql
-- Check estimates_table has new columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'estimates_table' 
  AND column_name IN ('chemicals_used', 'approval_required_by', 'ready_for_accounts', 'target_accounts_type');

-- Check invoices has JSONB columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'invoices' 
  AND column_name IN ('line_items', 'extra');

-- Check chemicals count
SELECT COUNT(*) AS total_chemicals FROM chemicals;

-- Check functions exist and have correct signatures
SELECT 
  p.proname AS function_name,
  pg_get_function_arguments(p.oid) AS arguments,
  pg_get_function_result(p.oid) AS returns
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.proname IN ('can_generate_estimate', 'can_generate_estimate_any', 'assign_pest_request_by_location')
ORDER BY p.proname, p.oid;
\`\`\`

## ⚠️ Troubleshooting

### If migration fails with "column already exists"
- ✅ This is OK! Script uses `IF NOT EXISTS` guards
- ✅ Continue with remaining steps

### If function errors persist
- Run this to drop ALL overloads:
\`\`\`sql
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT oid::regprocedure AS sig
    FROM pg_proc
    WHERE proname IN ('can_generate_estimate', 'assign_pest_request_by_location')
  LOOP
    EXECUTE format('DROP FUNCTION IF EXISTS %s CASCADE', r.sig);
  END LOOP;
END$$;
\`\`\`
- Then re-run `FIX_ESTIMATE_SCHEMA_ERRORS.sql`

### If RLS errors persist
- Check user roles are assigned correctly in `user_profiles` table
- Verify location_id is set for all users
- Admin/Director roles have override privileges

### If chemicals list is empty
- Re-run `scripts/SEED_CHEMICALS.sql`
- Or manually insert via SQL Editor:
\`\`\`sql
INSERT INTO chemicals (name) VALUES 
  ('Fipronil 2.5% SC'),
  ('Cypermethrin 10% EC'),
  ('Brodifacoum 0.005% RB')
ON CONFLICT DO NOTHING;
\`\`\`

## 📝 What Happens After Migration

### Marketing Module
- ✅ "Start Work" opens estimate generation with pre-filled line items
- ✅ Chemical dropdowns populated from database
- ✅ Status shows "Estimate Generated" (not "Invoice Generated")
- ✅ JCR numbers visible and required for invoicing
- ✅ **Regional marketing staff can work on ANY request in their location without needing assignment**
- ✅ Head office marketing can work on all requests
- ✅ Module heads can override all restrictions

### Accounts Module
- ✅ Dashboard shows real metrics (invoices, payments, aging)
- ✅ Payment summary works without permission errors
- ✅ Can view chemicals list
- ✅ Pending estimates list shows approved estimates with JCR
- ✅ Regional accounts see only their location's data

### Estimates Workflow
- ✅ Auto-population from pest request services
- ✅ Duplicate prevention enforced
- ✅ Discount/commission thresholds trigger approval workflows
- ✅ Draft vs Send flows work correctly
- ✅ JSONB storage for chemicals_used line items

## 🎉 Success Indicators

After completing all steps, you should see:
- ✅ No 42703 errors in console
- ✅ No 42501 permission denied errors
- ✅ No 42725 function ambiguity errors
- ✅ No 42846 cast errors
- ✅ Chemicals list shows 5+ items
- ✅ Payment summary loads successfully
- ✅ Accounts dashboard displays charts
- ✅ Estimate generation auto-populates
- ✅ All pages load without "Failed to fetch" errors

## 📞 Support

If issues persist after running migration:
1. Check Supabase logs: Database → Logs → Postgres Logs
2. Verify PostgREST cache was restarted
3. Confirm user has correct role and location assigned
4. Check browser console for client-side errors

---

**Estimated Time:** 5-10 minutes total
**Impact:** Resolves all current runtime errors blocking core features
**Risk:** Low - uses IF NOT EXISTS guards and CREATE OR REPLACE patterns
