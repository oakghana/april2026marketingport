# 🔴 CRITICAL: SQL Migration Instructions

## ⚠️ Execute This FIRST Before Testing

The application currently uses workarounds for missing foreign key constraints. You **MUST** execute this SQL migration to make all fixes permanent.

---

## 📍 Step-by-Step Instructions

### Step 1: Open Supabase Dashboard
1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Select your project
3. Click **SQL Editor** in the left sidebar

### Step 2: Open Migration File
1. In VS Code, open: `scripts/fix-pest-services-foreign-key.sql`
2. Select ALL content (Ctrl+A)
3. Copy (Ctrl+C)

### Step 3: Execute Migration
1. In Supabase SQL Editor, click **"New Query"**
2. Paste the SQL (Ctrl+V)
3. Click **"Run"** button (or press F5)

### Step 4: Verify Success
You should see output similar to:
\`\`\`
Foreign key fk_pest_service_type created successfully
Foreign key fk_user_rank created successfully
Foreign key fk_user_department created successfully
Verification complete: 3 foreign key constraints confirmed
\`\`\`

---

## 🔍 What This Migration Does

### Creates 3 Foreign Key Constraints:

#### 1. **pest_request_services → pest_service_types**
\`\`\`sql
ALTER TABLE pest_request_services
ADD CONSTRAINT fk_pest_service_type
FOREIGN KEY (service_id) REFERENCES pest_service_types(id)
ON DELETE RESTRICT;
\`\`\`
**Impact:** Services will load permanently in pest requests PDFs

#### 2. **user_profiles → ranks**
\`\`\`sql
ALTER TABLE user_profiles
ADD CONSTRAINT fk_user_rank
FOREIGN KEY (rank_id) REFERENCES ranks(id)
ON DELETE SET NULL;
\`\`\`
**Impact:** Fixes meeting requests error, enables rank display

#### 3. **user_profiles → departments**
\`\`\`sql
ALTER TABLE user_profiles
ADD CONSTRAINT fk_user_department
FOREIGN KEY (department_id) REFERENCES departments(id)
ON DELETE SET NULL;
\`\`\`
**Impact:** Prevents future department relationship issues

---

## ✅ After Migration Checklist

### 1. Hard Refresh Browser
Clear cache to ensure fresh API calls:
- **Windows:** Ctrl + Shift + R
- **Mac:** Cmd + Shift + R

### 2. Test Services Loading
1. Navigate to: `/dashboard/pest-requests`
2. Click any request with services
3. **Expected:** All services display (no empty arrays)

### 3. Test Pest PDF
1. Open pest request #2 (has 6 services)
2. Generate PDF
3. **Expected:** 
   - Services listed with Roman numerals: I., II., III., IV., V., VI.
   - All 6 services visible (Bees, CLIENT PEST, OAKK SERVICE PEST, Bats, Cockroach Control, Bees)
   - Professional format with clean spacing

### 4. Test Meeting Requests
1. Navigate to: `/dashboard/marketing/meetings`
2. Click any meeting request
3. **Expected:** 
   - No "relationship not found" error
   - Rank displays correctly
   - Page loads without 500 error

### 5. Test Meeting PDF
1. From meeting detail page, generate PDF
2. **Expected:**
   - Modern color scheme (#2c5282 blue)
   - Status badge with correct color
   - Styled info boxes
   - Professional signature blocks

---

## 🚨 Troubleshooting

### Error: "constraint already exists"
**Solution:** Migration is idempotent - already executed. Check constraints exist:
\`\`\`sql
SELECT constraint_name, table_name 
FROM information_schema.table_constraints
WHERE constraint_name IN (
  'fk_pest_service_type',
  'fk_user_rank', 
  'fk_user_department'
);
\`\`\`

### Error: "violates foreign key constraint"
**Cause:** Existing data has invalid references (e.g., service_id pointing to non-existent pest_service_types.id)

**Solution:** Clean orphaned records first:
\`\`\`sql
-- Find orphaned services
SELECT * FROM pest_request_services 
WHERE service_id IS NOT NULL 
AND service_id NOT IN (SELECT id FROM pest_service_types);

-- Option 1: Set to NULL (makes them custom services)
UPDATE pest_request_services 
SET service_id = NULL 
WHERE service_id IS NOT NULL 
AND service_id NOT IN (SELECT id FROM pest_service_types);

-- Then re-run the migration
\`\`\`

### Error: "relation does not exist"
**Cause:** Table name mismatch

**Solution:** Verify table names in Supabase:
\`\`\`sql
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
  'pest_request_services',
  'pest_service_types',
  'user_profiles',
  'ranks',
  'departments'
);
\`\`\`

---

## 📊 Verification Queries

### Check All Constraints Exist:
\`\`\`sql
SELECT
    tc.constraint_name, 
    tc.table_name, 
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
AND (
  tc.constraint_name = 'fk_pest_service_type'
  OR tc.constraint_name = 'fk_user_rank'
  OR tc.constraint_name = 'fk_user_department'
);
\`\`\`

**Expected Output:** 3 rows showing the three foreign keys

### Test Services Query:
\`\`\`sql
SELECT 
  prs.id,
  prs.service_id,
  prs.custom_service_name,
  pst.service_name AS pest_service_name
FROM pest_request_services prs
LEFT JOIN pest_service_types pst ON prs.service_id = pst.id
WHERE prs.pest_request_id = '2'::UUID;
\`\`\`

**Expected:** All services from request #2 with proper names

### Test User Ranks Query:
\`\`\`sql
SELECT 
  up.id,
  up.full_name,
  up.rank_id,
  r.rank_name
FROM user_profiles up
LEFT JOIN ranks r ON up.rank_id = r.id
WHERE up.rank_id IS NOT NULL
LIMIT 5;
\`\`\`

**Expected:** Users with their rank names displayed

---

## 🔄 Rollback (If Needed)

If you need to remove the constraints:

\`\`\`sql
-- Remove pest service constraint
ALTER TABLE pest_request_services 
DROP CONSTRAINT IF EXISTS fk_pest_service_type;

-- Remove user rank constraint
ALTER TABLE user_profiles 
DROP CONSTRAINT IF EXISTS fk_user_rank;

-- Remove user department constraint
ALTER TABLE user_profiles 
DROP CONSTRAINT IF EXISTS fk_user_department;
\`\`\`

⚠️ **Warning:** This will revert to the broken state with missing relationships!

---

## 📞 Need Help?

If migration fails or issues persist:

1. **Copy exact error message** from Supabase SQL Editor
2. **Check Supabase Logs:** Dashboard → Logs → API Logs
3. **Check terminal output** for `[v0]` prefixed logs
4. **Verify table structure** matches schema documented in `COMPREHENSIVE_SESSION_SUMMARY.md`

---

## 🎯 Success Criteria

After executing migration and refreshing browser, you should see:

✅ All 6 services display in pest request #2
✅ Meeting detail page loads without errors
✅ Pest PDF shows services with Roman numerals
✅ Meeting PDF has modern color-coded design
✅ No "relationship not found" errors in browser console
✅ Terminal logs show successful service fetching

---

**File Location:** `scripts/fix-pest-services-foreign-key.sql`
**Priority:** 🔴 CRITICAL - Execute before testing any changes
**Estimated Time:** 1-2 minutes
**Reversible:** Yes (see Rollback section)
