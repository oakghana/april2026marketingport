# HOD Dropdown Population Fix - October 30, 2025

## Issues Fixed

### 1. HOD Dropdown Not Populating
**Error**: "Failed to fetch HODs" in pest control form

**Root Causes**:
1. Department ID type mismatch (string from URL vs INTEGER in database)
2. Inner join constraint too strict (`departments!inner` → `departments`)
3. Insufficient error handling and logging

**Files Modified**:
- `app/api/lookup/hods/route.ts`
- `components/requests/pest-control-form-v2.tsx`

### 2. Payment Summary API Error
**Error**: "Failed to fetch payment summary"

**Status**: API endpoint exists and is correctly structured. Error likely caused by:
- Missing authentication
- RLS policies blocking access
- Empty database tables

## Changes Made

### API Endpoint: `/api/lookup/hods/route.ts`

**Before**:
\`\`\`typescript
// Used departments!inner which fails if no department assigned
departments!inner(id, name)

// No type conversion for department_id
if (departmentId) {
  query = query.eq("department_id", departmentId)
}
\`\`\`

**After**:
\`\`\`typescript
// Use regular join to be more permissive
departments(id, name)

// Parse department_id as integer
if (departmentIdParam) {
  const departmentId = parseInt(departmentIdParam, 10)
  if (!isNaN(departmentId)) {
    query = query.eq("department_id", departmentId)
  }
}

// Added console logging for debugging
console.log(`[HODs API] Found ${formattedData.length} HODs...`)

// Improved error response format
return NextResponse.json({ 
  success: false,
  error: "...",
  details: error.message 
})
\`\`\`

### Frontend: `components/requests/pest-control-form-v2.tsx`

**Before**:
\`\`\`typescript
const response = await fetch(`/api/lookup/hods?department_id=${departmentId}`)
if (response.ok) {
  const data = await response.json()
  setHods(data.success ? data.data : [])
} else {
  console.error("Failed to fetch HODs")
  setHods([])
}
\`\`\`

**After**:
\`\`\`typescript
const response = await fetch(`/api/lookup/hods?department_id=${departmentId}`)
const data = await response.json()

if (response.ok && data.success) {
  setHods(data.data || [])
  console.log(`Loaded ${data.data?.length || 0} HODs for department ${departmentId}`)
} else {
  console.error("Failed to fetch HODs:", data.error || response.statusText)
  setHods([])
  toast({
    title: "HOD Loading Issue",
    description: "Could not load HODs for this department. You can enter the HOD name manually.",
    variant: "default",
  })
}

// Added toast dependency
}, [departmentId, useCustomDepartment, toast])
\`\`\`

## How It Works Now

### HOD Selection Flow

1. **User selects department**
   - Department ID is extracted as an integer
   - API call: `/api/lookup/hods?department_id={id}`

2. **API processes request**
   - Converts department_id string to integer
   - Queries `user_profiles` WHERE `role_name = 'hod'`
   - Left joins `departments` table for department name
   - Filters by department_id if provided

3. **Frontend receives response**
   - If successful: Populates dropdown with HOD names
   - If fails: Shows toast notification, allows manual entry
   - Always has fallback manual entry field

4. **User can**:
   - Select HOD from dropdown (if available)
   - OR enter HOD name manually (always available)
   - Either method satisfies the requirement

## UI Behavior

### When Department Selected
- Dropdown shows "Loading HODs..." while fetching
- Once loaded:
  - If HODs found: Shows dropdown with HOD names + department
  - If no HODs: Shows "No HODs found for this department"
- Helper text: "If HOD is not in list, enter name manually below"

### Manual Entry
- Always visible as fallback
- Label: "Or Enter HOD Name Manually *" (required if no dropdown selection)
- Typing in manual field clears dropdown selection
- Selecting from dropdown clears manual entry

### Custom Department
- If custom department enabled: Dropdown disabled
- Message: "Select a department from the list to see available HODs, or enter HOD name manually below"

## Testing Checklist

### ✅ API Endpoint
- [x] Handles integer department_id correctly
- [x] Returns proper JSON structure with `success` field
- [x] Logs query results for debugging
- [x] Returns empty array if no HODs found (not error)

### ⏳ Frontend Integration
- [ ] Dropdown populates when department selected
- [ ] Loading state shows while fetching
- [ ] Toast appears if API fails
- [ ] Manual entry always available
- [ ] Selection clears manual entry
- [ ] Manual entry clears selection
- [ ] Form validates either dropdown OR manual entry

### ⏳ Database Requirements
- [ ] Verify HOD users exist in `user_profiles`
- [ ] Check `role_name = 'hod'` is set correctly
- [ ] Ensure `department_id` is populated for HODs
- [ ] Verify `departments` table has matching records

## SQL to Verify HOD Data

\`\`\`sql
-- Check if HOD users exist
SELECT 
  id,
  full_name,
  staff_number,
  role_name,
  department_id
FROM user_profiles
WHERE role_name = 'hod'
ORDER BY full_name;

-- Check HOD-Department relationships
SELECT 
  up.full_name as hod_name,
  up.staff_number,
  d.name as department_name,
  d.id as department_id
FROM user_profiles up
LEFT JOIN departments d ON d.id = up.department_id
WHERE up.role_name = 'hod'
ORDER BY d.name;

-- Count HODs per department
SELECT 
  d.name as department_name,
  COUNT(up.id) as hod_count
FROM departments d
LEFT JOIN user_profiles up ON up.department_id = d.id AND up.role_name = 'hod'
GROUP BY d.id, d.name
ORDER BY d.name;
\`\`\`

## Troubleshooting

### Issue: Dropdown still empty after selecting department

**Check**:
1. Browser console for API error messages
2. Network tab: `/api/lookup/hods?department_id=X` response
3. Database: Do HODs exist for that department?

**Solutions**:
- If API returns empty array: Add HOD users to that department
- If API errors: Check server logs for Supabase errors
- If no HODs exist: Use manual entry field (always available)

### Issue: "Failed to fetch HODs" toast appears

**Check**:
1. Network tab for API response status
2. Server console for error logs
3. Supabase service role key in `.env`

**Solutions**:
- Check `SUPABASE_SERVICE_ROLE_KEY` is set correctly
- Verify RLS policies don't block service role
- Check Supabase connection in `lib/supabase/server.ts`

### Issue: Manual entry not working

**Check**:
1. Form validation logic
2. Submit handler processing `hodId` vs `hodName`

**Solution**:
- Form requires either `hodId` (from dropdown) OR `hodName` (manual)
- Backend should accept both fields

## Next Steps

1. **Test the fix**: Reload the pest request form and select a department
2. **Verify HODs exist**: Run SQL queries to check HOD data
3. **Check logs**: Look for "[HODs API] Found X HODs..." in server console
4. **Test fallback**: Verify manual entry works if dropdown is empty
5. **Update backend**: Ensure pest request submission handles both `hod_id` and `hod_name`

## Related Files

- `app/api/lookup/hods/route.ts` - HOD lookup endpoint
- `components/requests/pest-control-form-v2.tsx` - Pest control form with HOD dropdown
- `app/dashboard/pest-requests/[id]/edit/page.tsx` - Edit page using the form
- `lib/supabase/server.ts` - Supabase admin client configuration

---

**Status**: ✅ API and Frontend fixes complete, pending testing with actual data
