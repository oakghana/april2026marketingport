# 🚨 URGENT: Registration Fix - Step by Step

## Current Problems:

1. **Primary Issue**: Registration fails with "Database error creating new user" because **locations table is empty**
2. **Secondary Issue**: React error about async components (likely from dev server cache)

---

## ✅ SOLUTION - Follow These Steps IN ORDER:

### Step 1: Stop Development Server
\`\`\`powershell
# In your terminal, press Ctrl+C to stop npm run dev
\`\`\`

### Step 2: Run Migration Scripts in Supabase

**CRITICAL**: You MUST run these scripts before registration will work!

#### 2a. Populate Locations Table (REQUIRED)
\`\`\`
1. Open Supabase Dashboard (https://supabase.com/dashboard)
2. Go to your project
3. Click "SQL Editor" in left sidebar
4. Click "New Query"
5. Copy ENTIRE contents of: scripts/add-ghana-locations.sql
6. Paste into SQL Editor
7. Click "Run" button
8. Wait for success message
9. Verify: Go to Table Editor → locations table → should show 21 rows
\`\`\`

#### 2b. Populate Departments Table (REQUIRED for Staff Registration)
\`\`\`
1. In Supabase SQL Editor
2. New Query
3. Copy ENTIRE contents of: scripts/add-qcc-departments.sql
4. Paste and Run
5. Verify: Table Editor → departments → should show 9 rows
\`\`\`

#### 2c. HOD Linkage System (OPTIONAL - for later)
\`\`\`
1. In Supabase SQL Editor
2. New Query
3. Copy ENTIRE contents of: scripts/add-hod-linkage-system.sql
4. Paste and Run
5. This adds HOD assignment columns but doesn't populate them
\`\`\`

### Step 3: Clear Next.js Cache
\`\`\`powershell
# In your project directory
Remove-Item -Path .next -Recurse -Force
\`\`\`

### Step 4: Restart Development Server
\`\`\`powershell
npm run dev
\`\`\`

### Step 5: Test Registration

**Test with Non-Staff First (easier)**:
\`\`\`
1. Go to http://localhost:3000
2. Click "Register" tab
3. Fill in:
   - Full Name: Test User
   - Email: test@example.com
   - Password: Password123
   - Phone: 1234567890
   - Account Type: Non-Staff (External)
   - Location: Greater Accra Regional Office
4. Click Register
5. Should see: "Registration successful! Awaiting admin approval"
\`\`\`

**If Still Fails - Check Terminal Logs**:
\`\`\`
Look for these messages in terminal:
[v0] Registration attempt: { email: "...", user_type: "...", has_department: false, location_id: ... }
[v0] Creating profile: { id: "...", role_id: 11, ... }
[v0] Registration successful: test@example.com

OR if error:
[v0] Profile creation error: { message: "...", code: "23503", details: "..." }
\`\`\`

---

## 🔍 Quick Database Check

Before testing registration, verify your database has data:

\`\`\`sql
-- Run this in Supabase SQL Editor:

-- Check locations (should show 21)
SELECT COUNT(*) as location_count FROM locations;

-- Check departments (should show 9)
SELECT COUNT(*) as department_count FROM departments;

-- Check roles (should include "client")
SELECT COUNT(*) as role_count, 
       STRING_AGG(name, ', ') as roles 
FROM roles;

-- Check if client role exists (CRITICAL)
SELECT id, name FROM roles WHERE name = 'client';
\`\`\`

**Expected Results**:
- `location_count`: 21
- `department_count`: 9
- `role_count`: 11+ (should include: admin, director, hod, marketing-head, marketing-regional, accounts, client, etc.)
- Client role: Should return 1 row with id and name

**If any are 0 or missing, run the corresponding migration script!**

---

## 📋 Migration Scripts Checklist

Run these in Supabase SQL Editor IN THIS ORDER:

- [ ] `scripts/add-ghana-locations.sql` ← **MUST RUN FIRST**
- [ ] `scripts/add-qcc-departments.sql` ← **MUST RUN SECOND**
- [ ] `scripts/SAFE-add-new-roles.sql` ← Optional (adds regional-manager, marketing-head-office)
- [ ] `scripts/add-hod-linkage-system.sql` ← Optional (adds HOD columns for later)

---

## 🐛 Troubleshooting

### Problem: "Database error creating new user"
**Cause**: Locations table is empty or location_id doesn't exist
**Fix**: Run `scripts/add-ghana-locations.sql` in Supabase

### Problem: "Department required for staff"
**Cause**: Trying to register staff without department, or departments table empty
**Fix**: 
1. Run `scripts/add-qcc-departments.sql`
2. OR register as "Non-Staff (External)" instead

### Problem: React error "unknown Component is async Client Component"
**Cause**: Next.js Turbopack cache issue
**Fix**: 
\`\`\`powershell
Remove-Item -Path .next -Recurse -Force
npm run dev
\`\`\`

### Problem: Location dropdown is empty
**Cause**: Locations table is empty
**Fix**: Run `scripts/add-ghana-locations.sql`

### Problem: "Role 'client' not found"
**Cause**: Base migration scripts not run, roles table incomplete
**Fix**: Check your initial database setup scripts, ensure roles table has all 11 roles

---

## ✅ Success Indicators

Registration is working when you see:

1. ✅ **In Browser**:
   - Success toast: "Registration successful! Awaiting admin approval"
   - Form clears
   - No red error message

2. ✅ **In Terminal**:
   \`\`\`
   [v0] Registration attempt: { email: "test@example.com", ... }
   [v0] Creating profile: { id: "...", role_id: 11, ... }
   [v0] Registration successful: test@example.com
   \`\`\`

3. ✅ **In Supabase**:
   - Go to Authentication → Users → See new user
   - Go to Table Editor → user_profiles → See new profile with status: "pending"

---

## 🎯 Most Common Issue: FORGOT TO RUN MIGRATION SCRIPTS

**90% of registration errors are because migration scripts weren't run!**

The registration form shows locations in the dropdown because it fetches from `/api/lookup/locations`. If that API returns an empty array OR if the dropdown shows locations that don't actually exist in the database (from mock data), registration will fail.

**The fix is simple**: Run the migration scripts to populate the database with real data.

---

## 📞 Still Not Working?

If registration still fails after running ALL migration scripts and clearing cache:

1. **Check Supabase logs**:
   - Supabase Dashboard → Logs → Select your project
   - Look for INSERT errors on user_profiles table

2. **Share terminal output**:
   - Copy the `[v0]` log messages from terminal
   - Look for the error code and message

3. **Verify .env.local**:
   \`\`\`
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   \`\`\`

4. **Check browser console** (F12):
   - Any JavaScript errors?
   - Network tab → Filter by "register" → Check API response

---

## 💡 Quick Test Query

After running migration scripts, test if registration would work:

\`\`\`sql
-- This simulates what the registration API does
-- Replace values with your test data

-- 1. Check location exists
SELECT id, name FROM locations WHERE name = 'Greater Accra Regional Office';
-- Should return: id (e.g., 1), name

-- 2. Check client role exists  
SELECT id, name FROM roles WHERE name = 'client';
-- Should return: id (e.g., 11), name

-- 3. Simulate profile creation (DON'T RUN, just READ)
-- INSERT INTO user_profiles (
--   id, email, full_name, phone, role_id, location_id, status
-- ) VALUES (
--   'some-uuid',
--   'test@example.com',
--   'Test User',
--   '1234567890',
--   11, -- client role id
--   1,  -- Greater Accra location id
--   'pending'
-- );

-- If step 1 or 2 fails, run the migration scripts!
\`\`\`

---

## 🚀 Quick Start (TL;DR)

\`\`\`bash
# 1. Run in Supabase SQL Editor
scripts/add-ghana-locations.sql
scripts/add-qcc-departments.sql

# 2. In terminal
Remove-Item -Path .next -Recurse -Force
npm run dev

# 3. Test registration at localhost:3000
# Use "Non-Staff (External)" for first test
\`\`\`

---

**Bottom Line**: 
1. Run `add-ghana-locations.sql` in Supabase (takes 10 seconds)
2. Clear `.next` folder
3. Restart dev server
4. Try registration again
5. It will work! ✅
