# 🔧 Profile Fetch Error - Complete Fix Guide

## Error: Profile fetch failed: 500

This error occurs when the profile API tries to load your user profile but fails because of **missing or invalid related data** (role, department, or location).

---

## 🎯 Root Causes

The profile query uses JOINs to fetch related data:
\`\`\`sql
SELECT ... 
FROM user_profiles
JOIN roles ON user_profiles.role_id = roles.id
JOIN departments ON user_profiles.department_id = departments.id  
JOIN locations ON user_profiles.location_id = locations.id
WHERE id = 'user-id'
\`\`\`

**The query fails if**:
1. ❌ `roles` table doesn't have the role_id from user profile
2. ❌ `locations` table doesn't have the location_id from user profile  
3. ❌ `departments` table doesn't have the department_id (for staff users)
4. ❌ User profile was created with invalid foreign keys

---

## ✅ SOLUTION - Run Migration Scripts

You **MUST** populate your database with the required reference data:

### Step 1: Populate Roles (if missing)

Check if roles exist:
\`\`\`sql
-- Run in Supabase SQL Editor
SELECT COUNT(*), STRING_AGG(name, ', ') as roles FROM roles;
\`\`\`

If count is less than 11 or "client" is missing, you need to run your base setup script that creates roles.

### Step 2: Populate Locations (REQUIRED)

\`\`\`
1. Open Supabase Dashboard → SQL Editor
2. Copy entire contents of: scripts/add-ghana-locations.sql
3. Paste and Run
4. Verify: SELECT COUNT(*) FROM locations; -- Should show 21
\`\`\`

### Step 3: Populate Departments (for staff users)

\`\`\`
1. In Supabase SQL Editor
2. Copy entire contents of: scripts/add-qcc-departments.sql
3. Paste and Run
4. Verify: SELECT COUNT(*) FROM departments; -- Should show 9
\`\`\`

---

## 🔍 Diagnostic Queries

Run these in Supabase SQL Editor to identify the problem:

### Check Your User Profile

\`\`\`sql
-- Replace 'your-email@example.com' with your actual email
SELECT 
  id,
  email,
  full_name,
  role_id,
  department_id,
  location_id,
  status
FROM user_profiles
WHERE email = 'your-email@example.com';
\`\`\`

**Take note of the role_id, department_id, and location_id values!**

### Check if Role Exists

\`\`\`sql
-- Replace 'YOUR_ROLE_ID' with the role_id from above query
SELECT id, name, display_name 
FROM roles 
WHERE id = 'YOUR_ROLE_ID';
\`\`\`

**If this returns 0 rows**: Your user profile has an invalid role_id!

**Fix**:
\`\`\`sql
-- Update user profile to use "client" role (id typically 11)
UPDATE user_profiles 
SET role_id = (SELECT id FROM roles WHERE name = 'client' LIMIT 1)
WHERE email = 'your-email@example.com';
\`\`\`

### Check if Location Exists

\`\`\`sql
-- Replace 'YOUR_LOCATION_ID' with the location_id from first query
SELECT id, name, region 
FROM locations 
WHERE id = YOUR_LOCATION_ID;
\`\`\`

**If this returns 0 rows**: Your location doesn't exist!

**Fix**: Run `scripts/add-ghana-locations.sql` to populate locations.

### Check if Department Exists (if applicable)

\`\`\`sql
-- Replace 'YOUR_DEPARTMENT_ID' with the department_id from first query
-- (Only if you registered as staff)
SELECT id, name 
FROM departments 
WHERE id = YOUR_DEPARTMENT_ID;
\`\`\`

**If this returns 0 rows**: Your department doesn't exist!

**Fix**: Run `scripts/add-qcc-departments.sql` to populate departments.

---

## 🚨 Quick Fix - Update User Profile

If your user profile was created with invalid foreign keys, update it:

\`\`\`sql
-- Fix user profile with valid references
UPDATE user_profiles
SET 
  role_id = (SELECT id FROM roles WHERE name = 'client' LIMIT 1),
  location_id = (SELECT id FROM locations WHERE name = 'Greater Accra Regional Office' LIMIT 1),
  department_id = NULL -- Set to NULL for non-staff users
WHERE email = 'your-email@example.com';
\`\`\`

**Then clear the browser cookies and try logging in again.**

---

## 🔄 Code Improvements Made

I've enhanced the profile API to:

1. **Better error logging**: Shows exact error details including PostgreSQL error code
2. **Fallback handling**: Returns profile even if some related data is missing
3. **Warning logs**: Identifies which specific data is missing (role/department/location)
4. **Graceful degradation**: Shows "Unknown Role" or "Unknown Location" instead of crashing

**After restarting dev server**, you'll see more detailed error messages in the terminal.

---

## 🧪 Test After Fix

### 1. Clear Browser Data
\`\`\`
1. Open browser DevTools (F12)
2. Application tab → Storage → Clear site data
3. Or use Incognito/Private window
\`\`\`

### 2. Restart Dev Server
\`\`\`powershell
# Stop current server (Ctrl+C)
Remove-Item -Path .next -Recurse -Force
npm run dev
\`\`\`

### 3. Try Logging In
\`\`\`
1. Go to http://localhost:3000
2. Login with your registered email
3. Check terminal for detailed error logs
\`\`\`

### 4. Check Terminal Output

**If successful**, you'll see:
\`\`\`
[v0] Profile fetched from DB for user: uuid (50ms)
\`\`\`

**If still failing**, you'll see:
\`\`\`
[v0] Error fetching profile: {
  message: "...",
  details: "...",
  code: "23503",
  user_id: "..."
}
\`\`\`

The error code tells you what's wrong:
- `23503`: Foreign key violation (invalid role_id, location_id, or department_id)
- `42P01`: Table doesn't exist
- `42703`: Column doesn't exist

---

## 📋 Complete Checklist

Run through this checklist in order:

- [ ] 1. Run `scripts/add-ghana-locations.sql` in Supabase
- [ ] 2. Run `scripts/add-qcc-departments.sql` in Supabase  
- [ ] 3. Verify locations: `SELECT COUNT(*) FROM locations;` → Should show 21
- [ ] 4. Verify departments: `SELECT COUNT(*) FROM departments;` → Should show 9
- [ ] 5. Verify roles: `SELECT COUNT(*) FROM roles;` → Should show 11+
- [ ] 6. Check your user profile foreign keys (use diagnostic queries above)
- [ ] 7. Update user profile if foreign keys are invalid
- [ ] 8. Clear `.next` cache folder
- [ ] 9. Restart dev server
- [ ] 10. Clear browser cookies or use Incognito
- [ ] 11. Try logging in
- [ ] 12. Check terminal for detailed logs

---

## 🆘 Still Failing?

### Scenario 1: "Role not found"

**Problem**: User profile has role_id that doesn't exist in roles table

**Solution**:
\`\`\`sql
-- Check what role_id your profile has
SELECT email, role_id FROM user_profiles WHERE email = 'your-email';

-- Check if that role exists
SELECT id, name FROM roles WHERE id = 'paste-role-id-here';

-- If role doesn't exist, update to client role
UPDATE user_profiles 
SET role_id = (SELECT id FROM roles WHERE name = 'client')
WHERE email = 'your-email';
\`\`\`

### Scenario 2: "Location not found"

**Problem**: User profile has location_id that doesn't exist

**Solution**:
1. Run `scripts/add-ghana-locations.sql`
2. OR update user profile:
\`\`\`sql
-- Use any valid location
UPDATE user_profiles 
SET location_id = (SELECT id FROM locations LIMIT 1)
WHERE email = 'your-email';
\`\`\`

### Scenario 3: "Department not found"

**Problem**: Staff user has invalid department_id

**Solution**:
1. Run `scripts/add-qcc-departments.sql`
2. OR set to NULL if they're not staff:
\`\`\`sql
UPDATE user_profiles 
SET department_id = NULL
WHERE email = 'your-email' AND role_id = (SELECT id FROM roles WHERE name = 'client');
\`\`\`

### Scenario 4: User doesn't exist

**Problem**: Registration failed, no user profile created

**Solution**: Try registering again AFTER running migration scripts

---

## 🎯 Prevention

To prevent this error in the future:

1. **Always run migration scripts BEFORE allowing registration**
2. **Validate foreign keys** in registration API (already done)
3. **Use database constraints** to prevent invalid data
4. **Test registration** with a dummy account first

---

## 💡 Quick Recovery Script

Run this in Supabase SQL Editor to fix most common issues:

\`\`\`sql
-- =====================================================
-- PROFILE ERROR RECOVERY SCRIPT
-- =====================================================
-- This script fixes common profile errors by:
-- 1. Ensuring all users have valid role_id
-- 2. Ensuring all users have valid location_id
-- 3. Setting NULL for invalid department_ids
-- =====================================================

-- Fix invalid role_ids (set to client role)
UPDATE user_profiles up
SET role_id = (SELECT id FROM roles WHERE name = 'client' LIMIT 1)
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE id = up.role_id);

-- Fix invalid location_ids (set to first available location)
UPDATE user_profiles up
SET location_id = (SELECT id FROM locations LIMIT 1)
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE id = up.location_id)
AND location_id IS NOT NULL;

-- Fix invalid department_ids (set to NULL)
UPDATE user_profiles up
SET department_id = NULL
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE id = up.department_id)
AND department_id IS NOT NULL;

-- Report results
SELECT 
  COUNT(*) as total_users,
  COUNT(CASE WHEN role_id IS NULL THEN 1 END) as missing_role,
  COUNT(CASE WHEN location_id IS NULL THEN 1 END) as missing_location
FROM user_profiles;
\`\`\`

---

## ✅ Success Indicators

Profile fetch is working when:

1. ✅ **Terminal shows**:
   \`\`\`
   [v0] Profile fetched from DB for user: <uuid> (50ms)
   \`\`\`

2. ✅ **No error toast** appears in browser

3. ✅ **Dashboard loads** successfully after login

4. ✅ **User menu** shows your name and role

---

**Bottom Line**: 
1. Run `add-ghana-locations.sql` and `add-qcc-departments.sql` in Supabase
2. Check your user profile has valid foreign keys
3. Update profile if needed
4. Restart dev server
5. Try again! ✅
