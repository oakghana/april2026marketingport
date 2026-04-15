# Pest Control Form Lookup Data Debugging Guide

## Issue
The pest control form dropdowns (departments, ranks, clients) are not populating with data from Supabase.

## What I Fixed

### 1. Updated Pest Control Form Data Handling
**File**: `components/requests/pest-control-form.tsx`

**Changes Made**:
- Simplified data parsing for all lookup endpoints
- Fixed locations handling to support the new direct array response format
- Removed unnecessary nested object checks for departments, ranks, and clients
- Added comprehensive console logging for debugging

**Before**:
\`\`\`typescript
setDepartments(Array.isArray(deptsData) ? deptsData : 
  Array.isArray(deptsData.departments) ? deptsData.departments : [])
\`\`\`

**After**:
\`\`\`typescript
setDepartments(Array.isArray(deptsData) ? deptsData : [])
\`\`\`

### 2. API Endpoints Status

All lookup endpoints are correctly configured:

| Endpoint | Column Mapping | Status |
|----------|---------------|--------|
| `/api/lookup/departments` | `name as department_name` | ✅ Correct |
| `/api/lookup/ranks` | `name as rank_name` | ✅ Correct |
| `/api/lookup/clients` | Returns `name` directly | ✅ Correct |
| `/api/lookup/locations` | Returns `name` directly | ✅ Correct |
| `/api/lookup/service-types` | Returns `service_name` | ✅ Correct |

## How to Debug

### Step 1: Check Browser Console
1. Open the pest control form: `http://localhost:3000/dashboard/pest-requests/new`
2. Open browser DevTools (F12) → Console tab
3. Look for these log messages:

\`\`\`
[PestControlForm] Starting lookup data fetch...
[PestControlForm] User: {user object}
[PestControlForm] Is non-staff: false
[PestControlForm] Response statuses: {serviceTypes: 200, locations: 200, ...}
[PestControlForm] Service types data: [...]
[PestControlForm] Locations data: [...]
[PestControlForm] Clients data: [...]
[PestControlForm] Departments data: [...]
[PestControlForm] Ranks data: [...]
\`\`\`

### Step 2: Check API Responses Directly
Open these URLs in your browser:

1. **Service Types**: http://localhost:3000/api/lookup/service-types
   - Should return: `[{id: 1, service_name: "...", ...}, ...]`

2. **Locations**: http://localhost:3000/api/lookup/locations
   - Should return: `[{id: "uuid", name: "...", region: "...", ...}, ...]`

3. **Clients**: http://localhost:3000/api/lookup/clients
   - Should return: `[{id: "uuid", name: "...", ...}, ...]`

4. **Departments**: http://localhost:3000/api/lookup/departments
   - Should return: `[{id: "uuid", department_name: "...", ...}, ...]`

5. **Ranks**: http://localhost:3000/api/lookup/ranks
   - Should return: `[{id: "uuid", rank_name: "...", level: 1, ...}, ...]`

### Step 3: Verify Database Tables Have Data

Run these queries in Supabase SQL Editor:

\`\`\`sql
-- Check if tables exist and have data
SELECT 'departments' as table_name, COUNT(*) as count FROM departments
UNION ALL
SELECT 'ranks', COUNT(*) FROM ranks
UNION ALL
SELECT 'clients', COUNT(*) FROM clients
UNION ALL
SELECT 'locations', COUNT(*) FROM locations
UNION ALL
SELECT 'pest_service_types', COUNT(*) FROM pest_service_types;

-- Check departments data
SELECT id, name, description FROM departments ORDER BY name LIMIT 10;

-- Check ranks data
SELECT id, name, level FROM ranks ORDER BY level LIMIT 10;

-- Check clients data
SELECT id, name, contact_person FROM clients ORDER BY name LIMIT 10;
\`\`\`

### Step 4: Check RLS Policies

Make sure RLS policies allow reading the data:

\`\`\`sql
-- Check RLS status
SELECT 
  tablename,
  rowsecurity
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('departments', 'ranks', 'clients', 'locations', 'pest_service_types');

-- View RLS policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename IN ('departments', 'ranks', 'clients', 'locations', 'pest_service_types');
\`\`\`

## Common Issues and Solutions

### Issue 1: Tables are Empty
**Symptom**: API returns `[]` empty arrays
**Solution**: Run the population scripts:
- Script 31: Populates 41 departments
- Script 18: Populates pest services
- Script 19: Populates ranks
- Script 20: Populates clients

\`\`\`bash
# In Supabase SQL Editor, run these scripts in order:
scripts/18-populate-pest-services.sql
scripts/19-populate-ranks.sql
scripts/20-populate-clients.sql
scripts/31-populate-departments.sql
\`\`\`

### Issue 2: RLS Blocks Access
**Symptom**: API returns 200 but data is empty, or 403/401 errors
**Solution**: Check RLS policies allow SELECT for authenticated users

\`\`\`sql
-- Add policy to allow all authenticated users to read departments
CREATE POLICY "Allow authenticated read departments"
  ON departments FOR SELECT
  TO authenticated
  USING (true);

-- Similar for other tables
CREATE POLICY "Allow authenticated read ranks"
  ON ranks FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated read clients"
  ON clients FOR SELECT
  TO authenticated
  USING (true);
\`\`\`

### Issue 3: API Credentials Missing
**Symptom**: 500 errors, console shows Supabase connection errors
**Solution**: Check `.env.local` file has correct values:

\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
\`\`\`

### Issue 4: User Not Logged In
**Symptom**: Console shows "User: null" or "User: undefined"
**Solution**: Make sure you're logged in to the application first

### Issue 5: Wrong User Role
**Symptom**: Departments/Ranks/Clients dropdowns don't appear
**Solution**: The form checks `user.role_name !== "non-staff"`. Make sure your user has a staff role.

## Testing Checklist

- [ ] Dev server running on http://localhost:3000
- [ ] Logged in with a staff user account
- [ ] Browser console shows no errors
- [ ] API endpoints return data (test URLs directly)
- [ ] Database tables have records (run verification queries)
- [ ] RLS policies allow SELECT for authenticated users
- [ ] Form shows "Loading..." placeholders initially
- [ ] Dropdowns populate after loading completes

## Expected Behavior

**For Staff Users**:
1. Form loads with 5 dropdowns initially disabled
2. Console logs show "Starting lookup data fetch..."
3. After ~1-2 seconds, all 5 API responses return 200
4. Console logs show data arrays for each lookup
5. Dropdowns become enabled and show options
6. Each dropdown shows proper count (e.g., "41 departments", "199 clients")

**For Non-Staff Users**:
1. Form loads with only 2 dropdowns (service type, location)
2. Department, Rank, and Client fields don't appear
3. Additional fields for non-staff appear (facility type, number of rooms, etc.)

## Next Steps

1. Check browser console logs
2. Test API endpoints directly
3. Verify database has data
4. Check RLS policies if data exists but not loading
5. Review the console output and share any errors you see

---

**Server Status**: ✅ Running on http://localhost:3000
**Recent Changes**: ✅ Form updated with simplified data parsing and debug logging
**API Endpoints**: ✅ All configured correctly
**Database Scripts**: ⚠️ Need to verify if run in your Supabase instance
