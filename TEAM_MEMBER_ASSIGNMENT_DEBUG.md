# Team Member Assignment Debugging Guide

## Issue
Team members are not populating in the assignment dropdown at the head office marketing module when trying to assign a pest request to staff.

## Recent Fixes Applied
1. Changed locations JOIN from INNER to LEFT in the API (handles users without location_id)
2. Added comprehensive console logging
3. Added user-friendly error messages

## How to Debug

### Step 1: Open Browser Console
1. Press **F12** to open Developer Tools
2. Go to the **Console** tab
3. Clear the console (trash icon)

### Step 2: Try to Assign a Request
1. Go to the Pest Requests list page
2. Click the **Assign** button (person icon) on any request
3. Watch the console for log messages

### Step 3: Check Console Logs
You should see these logs in order:

\`\`\`
[Pest Requests List] Fetching team members for assignment...
[Team Members] Current user role: marketing-head-office
[Team Members] Head office only filter: true
[Team Members] Available role IDs: { headOfficeAssignable: [...], regionalAssignable: [...] }
[Team Members] Applying head office role filter
[Team Members] Returning X members out of Y total
[Pest Requests List] Team members API response: { success: true, data: [...], count: X, total: Y }
[Pest Requests List] Head office marketing staff fetched: [...]
\`\`\`

### Step 4: Diagnose the Issue

#### Case 1: "No team members data received"
**Symptoms:** 
- Console shows `No team members data received`
- Toast message: "No Staff Found"

**Possible Causes:**
1. **No marketing staff in database** - Check if marketing staff users exist
2. **Incorrect role names** - Marketing staff must have role names: `marketing-head`, `marketing-head-office`, `marketing-regional`, or `marketing-staff`
3. **All staff inactive** - Check if `is_active` is `true` for marketing staff

**SQL to check:**
\`\`\`sql
-- Check marketing staff users
SELECT 
  up.id,
  up.full_name,
  up.email,
  up.is_active,
  r.name as role_name,
  l.name as location_name,
  l.type as location_type
FROM user_profiles up
JOIN roles r ON up.role_id = r.id
LEFT JOIN locations l ON up.location_id = l.id
WHERE r.name IN ('marketing-head', 'marketing-head-office', 'marketing-regional', 'marketing-staff')
AND up.is_active = true
ORDER BY up.full_name;
\`\`\`

#### Case 2: "Returning 0 members out of X total"
**Symptoms:**
- API finds users (total > 0)
- But after filtering, count is 0

**Possible Causes:**
1. **Head office location filter** - If `head_office_only=true`, only users at locations with `type='head-office'` are returned
2. **Missing location types** - Locations table needs `type` column with values like `'head-office'`, `'regional'`, `'branch'`

**SQL to fix location types:**
\`\`\`sql
-- Check location types
SELECT id, name, type FROM locations;

-- Update head office location
UPDATE locations 
SET type = 'head-office' 
WHERE name ILIKE '%head office%' OR name ILIKE '%HQ%';

-- Update regional locations
UPDATE locations 
SET type = 'regional' 
WHERE type IS NULL;
\`\`\`

#### Case 3: "Role IDs are empty"
**Symptoms:**
- Console shows `Available role IDs: { headOfficeAssignable: [], regionalAssignable: [] }`

**Possible Causes:**
- Role names in database don't match expected values

**SQL to check and fix:**
\`\`\`sql
-- Check existing marketing roles
SELECT id, name FROM roles WHERE name LIKE '%marketing%';

-- Ensure correct role names exist
INSERT INTO roles (name, display_name, description, created_at, updated_at)
VALUES 
  ('marketing-head', 'Marketing Head', 'Head of marketing department', NOW(), NOW()),
  ('marketing-head-office', 'Marketing Head Office', 'Head office marketing staff', NOW(), NOW()),
  ('marketing-regional', 'Regional Marketing', 'Regional marketing officer', NOW(), NOW()),
  ('marketing-staff', 'Marketing Staff', 'Marketing team member', NOW(), NOW())
ON CONFLICT (name) DO NOTHING;
\`\`\`

#### Case 4: "Error fetching team members"
**Symptoms:**
- Console shows error message
- Toast message: "Error Loading Staff"

**Possible Causes:**
1. **API endpoint not accessible**
2. **Database connection issues**
3. **Permission issues**

**Action:** Check the full error message in console and server logs

### Step 5: Verify Fix
After making database changes:
1. Refresh the page (Ctrl+F5 for hard refresh)
2. Open assignment dialog again
3. Check console logs
4. Team members should now appear in dropdown

## Quick Fixes

### If no users have marketing roles:
\`\`\`sql
-- Assign marketing role to existing user
UPDATE user_profiles 
SET role_id = (SELECT id FROM roles WHERE name = 'marketing-head-office')
WHERE email = 'your-email@example.com';
\`\`\`

### If locations don't have types:
\`\`\`sql
-- Set all locations to regional by default
UPDATE locations SET type = 'regional' WHERE type IS NULL;

-- Then set your head office
UPDATE locations 
SET type = 'head-office' 
WHERE name = 'Head Office'; -- adjust name as needed
\`\`\`

### If marketing users don't have location_id:
\`\`\`sql
-- Assign users to head office location
UPDATE user_profiles 
SET location_id = (SELECT id FROM locations WHERE type = 'head-office' LIMIT 1)
WHERE role_id IN (SELECT id FROM roles WHERE name LIKE '%marketing%')
AND location_id IS NULL;
\`\`\`

## Expected Behavior
After fixes:
1. ✅ Assignment dialog opens
2. ✅ Dropdown shows marketing staff names
3. ✅ Can select a staff member
4. ✅ Can set priority and notes
5. ✅ "Assign Request" button is enabled
6. ✅ Assignment completes successfully

## Contact Support
If issue persists after following this guide, provide:
1. Screenshot of browser console logs
2. Result of the SQL queries above
3. Screenshot of the assignment dialog
