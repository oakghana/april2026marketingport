# 🚨 Registration Error - SOLUTION

## Problem Diagnosis

Your registration is failing with **"Database error creating new user"** because:

❌ **The `locations` table is empty or missing required data**

When you select "Greater Accra Regional Office" from the dropdown and submit the registration form, the system tries to create a user profile with that location_id, but the database rejects it because:

- Foreign key constraint on `user_profiles.location_id` → `locations.id`
- The location you selected doesn't exist in the database yet
- Migration scripts haven't been run to populate the locations table

## 🔧 IMMEDIATE FIX (Required)

You **MUST** run these migration scripts in Supabase SQL Editor to populate your database:

### Step 1: Check Current Database State

Run this query in Supabase SQL Editor first:

\`\`\`sql
-- Copy/paste this entire query into Supabase SQL Editor
SELECT 
  'Locations' as table_name,
  COUNT(*) as total_rows,
  STRING_AGG(name, ', ') as sample_names
FROM locations
UNION ALL
SELECT 
  'Departments' as table_name,
  COUNT(*) as total_rows,
  STRING_AGG(name, ', ')
FROM departments
UNION ALL
SELECT 
  'Roles' as table_name,
  COUNT(*) as total_rows,
  STRING_AGG(name, ', ')
FROM roles;
\`\`\`

**Expected Results:**
- If `locations` shows **0 rows** → You MUST run `add-ghana-locations.sql`
- If `departments` shows **0 rows** → You MUST run `add-qcc-departments.sql`
- If `roles` doesn't show "client" → Registration will fail

### Step 2: Populate Locations Table (REQUIRED)

**File**: `scripts/add-ghana-locations.sql`

1. Open Supabase Dashboard
2. Go to SQL Editor
3. Copy the **entire contents** of `scripts/add-ghana-locations.sql`
4. Paste and click "Run"

This will add:
- ✅ 16 Ghana regions (Greater Accra, Ashanti, Western, etc.)
- ✅ 3 Major ports (Tema Port, Takoradi Port, Kaase)
- ✅ 2 Western subdivisions (Western North, Western South)
- ✅ **Total: 21 locations**

### Step 3: Populate Departments Table (REQUIRED for Staff)

**File**: `scripts/add-qcc-departments.sql`

1. In Supabase SQL Editor
2. Copy entire contents of `scripts/add-qcc-departments.sql`
3. Paste and click "Run"

This adds:
- ✅ IT Department
- ✅ HR Department
- ✅ AUDIT Department
- ✅ ACCOUNTS Department
- ✅ MARKETING Department
- ✅ TRANSPORT Department
- ✅ SECURITY Department
- ✅ RESEARCH Department
- ✅ OPERATIONS Department
- ✅ **Total: 9 departments**

### Step 4: Add Additional Roles (Optional but Recommended)

**File**: `scripts/SAFE-add-new-roles.sql`

This adds:
- ✅ `marketing-head-office` role
- ✅ `regional-manager` role
- ✅ Updates RLS policies for better permissions

## 🧪 Test Registration Again

After running the migration scripts:

1. **Refresh your browser** (hard refresh: Ctrl+F5 or Cmd+Shift+R)
2. Go to registration page
3. Fill in the form:
   - Full Name: Your Name
   - Email: test@example.com
   - Password: YourPassword123
   - Phone: Any number
   - Account Type: **Non-Staff (External)** ← This is safer for first test
   - Location: Select any location (they should all work now)
4. Click Register

## 📊 What Fixed in the Code

The registration API has been enhanced with:

✅ **Better Validation**
- Checks all required fields
- Validates department for staff users only
- Server-side validation before database calls

✅ **Comprehensive Logging**
- Terminal will show: `[v0] Registration attempt: { email, user_type, has_department, location_id }`
- Shows exactly what data is being sent
- Shows detailed error if it fails

✅ **Fixed Role Assignment**
- Changed from looking up "staff"/"non-staff" roles to using "client" role (id: 11)
- This role should exist in every setup
- Safer default for new users

✅ **Enhanced Error Reporting**
- Returns full PostgreSQL error details
- Shows error code (23503 = foreign key violation, 23505 = unique violation, etc.)
- Provides hints for fixing the issue

## 🔍 How to Debug Further (If Still Failing)

If registration still fails after running migrations, check the **terminal logs**:

1. Open your terminal where `npm run dev` is running
2. Look for these log messages when you try to register:

\`\`\`
[v0] Registration attempt: {
  email: 'test@example.com',
  user_type: 'non-staff',
  has_department: false,
  location_id: 1
}

[v0] Creating profile: {
  id: 'uuid-here',
  email: 'test@example.com',
  full_name: 'Your Name',
  phone: '123456789',
  role_id: 11,
  department_id: null,
  location_id: 1,
  status: 'pending'
}
\`\`\`

If you see an error, it will show:
\`\`\`
[v0] Profile creation error: {
  message: 'insert or update on table "user_profiles" violates foreign key constraint "user_profiles_location_id_fkey"',
  code: '23503',
  details: 'Key (location_id)=(1) is not present in table "locations".'
}
\`\`\`

This tells us **exactly** what's wrong:
- `23503` = Foreign key violation
- `location_id)=(1)` = The location with ID 1 doesn't exist
- Solution: Run `add-ghana-locations.sql` script

## 📋 Script Execution Order

For a clean setup, run scripts in this order:

1. ✅ `scripts/check-database-state.sql` ← Check what's missing
2. ✅ `scripts/add-ghana-locations.sql` ← Required for registration
3. ✅ `scripts/add-qcc-departments.sql` ← Required for staff registration
4. ✅ `scripts/SAFE-add-new-roles.sql` ← Optional: Adds new roles + RLS policies

## ✅ Success Indicators

Registration is working when:
- ✅ No error toast appears
- ✅ Success message shows: "Registration successful! Awaiting admin approval"
- ✅ Terminal shows: `[v0] Registration successful: email@example.com`
- ✅ You can see the new user in Supabase → Authentication → Users
- ✅ You can see the profile in Supabase → Table Editor → user_profiles

## 🚀 Quick Start (TL;DR)

\`\`\`bash
# 1. Open Supabase SQL Editor
# 2. Run these scripts in order:

# Check current state
scripts/check-database-state.sql

# Populate locations (REQUIRED)
scripts/add-ghana-locations.sql

# Populate departments (REQUIRED for staff)
scripts/add-qcc-departments.sql

# Add new roles (OPTIONAL)
scripts/SAFE-add-new-roles.sql

# 3. Refresh browser and try registration again
\`\`\`

## ⚠️ Important Notes

- **All scripts are 100% safe** - No data deletion, no table drops
- **Scripts are idempotent** - Can run multiple times safely
- **Transaction-wrapped** - Either all changes apply or none (no partial state)
- **Production-ready** - Used ON CONFLICT and proper constraint handling

## 🆘 Still Having Issues?

If registration still fails after running all scripts:

1. **Share the terminal logs** showing the `[v0]` messages
2. **Run the check query** and share the results
3. **Check browser console** (F12 → Console tab) for errors
4. **Verify Supabase connection** - Check environment variables in `.env.local`

---

**Bottom Line**: Run `add-ghana-locations.sql` and `add-qcc-departments.sql` in Supabase SQL Editor, then try registration again. The enhanced logging will show exactly what's happening.
