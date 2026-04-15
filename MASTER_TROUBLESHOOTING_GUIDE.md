# 🚨 MASTER TROUBLESHOOTING GUIDE - All Registration & Login Issues

## Current Situation

You're experiencing **cascading errors** because the database is not properly set up. Here's what's happening:

1. **Registration fails** → Locations table is empty
2. **Login fails** → Profile fetch fails because of invalid foreign keys
3. **Cache errors** → Next.js Turbopack cache corruption

**ALL of these stem from one root cause: Migration scripts haven't been run!**

---

## ⚡ ONE-MINUTE FIX

### Do This RIGHT NOW (In Order):

#### 1. Open Supabase Dashboard
\`\`\`
https://supabase.com/dashboard
→ Your Project
→ SQL Editor
→ New Query
\`\`\`

#### 2. Run These 2 Scripts (Copy/Paste/Run)

**Script 1: Locations** (REQUIRED)
\`\`\`
Copy entire contents of: scripts/add-ghana-locations.sql
Paste in SQL Editor
Click "Run"
Wait for: "✅ 21 locations added"
\`\`\`

**Script 2: Departments** (REQUIRED)
\`\`\`
Copy entire contents of: scripts/add-qcc-departments.sql  
Paste in SQL Editor
Click "Run"
Wait for: "✅ 9 departments added"
\`\`\`

#### 3. Fix Your PowerShell Terminal
\`\`\`powershell
# Stop server
Ctrl+C

# Clear cache
Remove-Item -Path .next -Recurse -Force

# Restart
npm run dev
\`\`\`

#### 4. Test
\`\`\`
http://localhost:3000
→ Try registering a new account
→ Use "Non-Staff (External)"
→ Select "Greater Accra Regional Office"
→ Submit
→ Should work! ✅
\`\`\`

---

## 🔍 What Each Error Means

### Error 1: "Database error creating new user"
- **Cause**: Locations table is empty
- **Location**: Registration page
- **Fix**: Run `add-ghana-locations.sql`

### Error 2: "Profile fetch failed: 500"
- **Cause**: User profile has invalid role_id or location_id
- **Location**: After login, when loading profile
- **Fix**: Run migration scripts + update user profile

### Error 3: "unknown Component is async Client Component"
- **Cause**: Next.js cache corruption
- **Location**: Dev server startup
- **Fix**: Delete `.next` folder and restart

---

## 📊 Database Status Check

Run this ONE query in Supabase to check everything:

\`\`\`sql
-- =====================================================
-- MASTER DATABASE STATUS CHECK
-- =====================================================
SELECT 'Locations' as table_name, COUNT(*)::text as count, 
       CASE WHEN COUNT(*) >= 21 THEN '✅' ELSE '❌ RUN add-ghana-locations.sql' END as status
FROM locations
UNION ALL
SELECT 'Departments', COUNT(*)::text, 
       CASE WHEN COUNT(*) >= 9 THEN '✅' ELSE '❌ RUN add-qcc-departments.sql' END
FROM departments  
UNION ALL
SELECT 'Roles', COUNT(*)::text,
       CASE WHEN COUNT(*) >= 11 THEN '✅' ELSE '❌ CHECK base setup script' END
FROM roles
UNION ALL
SELECT 'Users', COUNT(*)::text, '✅'
FROM user_profiles;

-- Check if client role exists (CRITICAL)
SELECT 
  CASE 
    WHEN EXISTS (SELECT 1 FROM roles WHERE name = 'client') 
    THEN '✅ Client role exists'
    ELSE '❌ Client role missing - registration will fail!'
  END as client_role_status;
\`\`\`

**Expected output**:
\`\`\`
Locations    | 21  | ✅
Departments  | 9   | ✅
Roles        | 11+ | ✅
Users        | ... | ✅
Client role exists: ✅
\`\`\`

**If any show ❌, run the indicated script!**

---

## 🛠️ Fix Existing User Profile

If you already registered but can't log in:

\`\`\`sql
-- 1. Find your user
SELECT id, email, role_id, location_id, department_id, status
FROM user_profiles
WHERE email = 'your-email@example.com';

-- 2. Check if references are valid
SELECT 
  CASE WHEN EXISTS (SELECT 1 FROM roles WHERE id = up.role_id) 
       THEN '✅ Valid role' 
       ELSE '❌ Invalid role_id: ' || COALESCE(up.role_id::text, 'NULL') 
  END as role_check,
  CASE WHEN EXISTS (SELECT 1 FROM locations WHERE id = up.location_id) 
       THEN '✅ Valid location' 
       ELSE '❌ Invalid location_id: ' || COALESCE(up.location_id::text, 'NULL')
  END as location_check,
  CASE WHEN up.department_id IS NULL 
       OR EXISTS (SELECT 1 FROM departments WHERE id = up.department_id)
       THEN '✅ Valid department'
       ELSE '❌ Invalid department_id: ' || up.department_id::text
  END as department_check
FROM user_profiles up
WHERE email = 'your-email@example.com';

-- 3. Fix invalid references
UPDATE user_profiles
SET 
  role_id = COALESCE(
    (SELECT id FROM roles WHERE id = role_id LIMIT 1),
    (SELECT id FROM roles WHERE name = 'client' LIMIT 1)
  ),
  location_id = COALESCE(
    (SELECT id FROM locations WHERE id = location_id LIMIT 1),
    (SELECT id FROM locations ORDER BY id LIMIT 1)
  ),
  department_id = CASE 
    WHEN department_id IS NOT NULL 
         AND NOT EXISTS (SELECT 1 FROM departments WHERE id = department_id)
    THEN NULL
    ELSE department_id
  END
WHERE email = 'your-email@example.com';
\`\`\`

---

## 🎯 Complete Setup Sequence

Follow this exact order:

### Phase 1: Database Setup (Supabase)

\`\`\`
1. ✅ Run scripts/add-ghana-locations.sql
2. ✅ Run scripts/add-qcc-departments.sql
3. ⚠️ Optional: scripts/SAFE-add-new-roles.sql (adds regional-manager, marketing-head-office)
4. ⚠️ Optional: scripts/add-hod-linkage-system.sql (for HOD assignments later)
\`\`\`

### Phase 2: Clear Cache (Local)

\`\`\`powershell
# Stop dev server
Ctrl+C

# Clear Next.js cache
Remove-Item -Path .next -Recurse -Force

# Clear browser
# Open browser → F12 → Application → Clear site data
# OR use Incognito/Private window
\`\`\`

### Phase 3: Restart & Test

\`\`\`powershell
# Start dev server
npm run dev

# Test registration
# 1. Go to http://localhost:3000
# 2. Click Register tab
# 3. Fill form:
#    - Full Name: Test User
#    - Email: test@example.com  
#    - Password: Password123
#    - Phone: 1234567890
#    - Account Type: Non-Staff (External)
#    - Location: Greater Accra Regional Office
# 4. Submit
# 5. Should see: "Registration successful!"
\`\`\`

---

## 📋 Verification Steps

After running migration scripts:

### 1. Verify Locations
\`\`\`sql
SELECT COUNT(*) as total, STRING_AGG(name, ', ') as sample_locations
FROM locations;
-- Expected: total = 21
\`\`\`

### 2. Verify Departments  
\`\`\`sql
SELECT COUNT(*) as total, STRING_AGG(name, ', ') as sample_departments
FROM departments;
-- Expected: total = 9
\`\`\`

### 3. Verify Roles
\`\`\`sql
SELECT name FROM roles ORDER BY name;
-- Expected to include: admin, client, director, hod, marketing-head, marketing-regional, accounts, etc.
\`\`\`

### 4. Test Registration API
\`\`\`bash
# In PowerShell (after dev server is running)
$body = @{
    email = "test@test.com"
    password = "Test123"
    full_name = "Test User"
    phone = "1234567890"
    user_type = "non-staff"
    location_id = 1
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/auth/register" -Method POST -Body $body -ContentType "application/json"
\`\`\`

Expected response:
\`\`\`json
{
  "message": "Registration successful",
  "user": { ... }
}
\`\`\`

---

## 🚑 Emergency Recovery

If everything is broken and you want to start fresh:

### Option 1: Reset Your User Profile

\`\`\`sql
-- Delete your broken user profile (NOT the auth user)
DELETE FROM user_profiles WHERE email = 'your-email@example.com';

-- Delete auth user (this logs you out)
-- Go to Supabase Dashboard → Authentication → Users → Delete user

-- Then register again (AFTER running migration scripts!)
\`\`\`

### Option 2: Fix Instead of Delete

\`\`\`sql
-- Update your user profile with valid data
UPDATE user_profiles
SET 
  role_id = (SELECT id FROM roles WHERE name = 'client'),
  location_id = (SELECT id FROM locations WHERE name = 'Greater Accra Regional Office'),
  department_id = NULL,
  status = 'active'  -- If admin approved you
WHERE email = 'your-email@example.com';
\`\`\`

---

## 📱 Quick Reference

### PowerShell Commands
\`\`\`powershell
# Clear cache and restart
Remove-Item -Path .next -Recurse -Force; npm run dev

# Kill stuck Node processes
Get-Process node | Stop-Process -Force
\`\`\`

### SQL Quick Fixes
\`\`\`sql
-- Fix all users with invalid foreign keys
UPDATE user_profiles SET 
  role_id = (SELECT id FROM roles WHERE name = 'client')
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE id = user_profiles.role_id);

UPDATE user_profiles SET
  location_id = (SELECT MIN(id) FROM locations)
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE id = user_profiles.location_id);
\`\`\`

---

## ✅ Success Checklist

You'll know everything is working when:

- [ ] Locations table has 21 rows
- [ ] Departments table has 9 rows  
- [ ] Roles table has "client" role
- [ ] Registration shows success toast
- [ ] No errors in browser console
- [ ] Terminal shows `[v0] Registration successful: email`
- [ ] Login works without errors
- [ ] Dashboard loads after login
- [ ] Profile shows your name and role

---

## 🆘 Still Need Help?

If you've run ALL migration scripts and STILL getting errors:

1. **Check .env.local file**:
   \`\`\`
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   \`\`\`

2. **Check Supabase project is running**:
   - Go to Supabase Dashboard
   - Check project status (green = healthy)

3. **Check terminal for detailed errors**:
   - Look for `[v0]` log messages
   - Share the complete error output

4. **Check browser console (F12)**:
   - Console tab for JavaScript errors
   - Network tab for failed API requests

---

## 💡 Pro Tips

1. **Always run migration scripts in a TEST database first**
2. **Keep a copy of your migration scripts** in version control
3. **Document your database schema** as you add features
4. **Use transactions** in migration scripts (all scripts already do this)
5. **Test registration with dummy accounts** before going live

---

**TL;DR**: 
1. Run `add-ghana-locations.sql` and `add-qcc-departments.sql` in Supabase
2. Delete `.next` folder
3. Restart dev server  
4. Try registration again
5. Everything will work! ✅

---

**Status**: 🔧 Fixable in 2 minutes!
