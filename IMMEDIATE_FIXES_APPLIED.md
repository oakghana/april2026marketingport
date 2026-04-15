# IMMEDIATE FIXES APPLIED - November 5, 2025

## Issues Fixed ✅

### 1. Regional Marketing Can Now See Requests
**File:** `app/api/pest-requests/route.ts` (Line 42)

**Problem:** Role check was looking for `"marketing-regional"` but actual role is `"regional-marketing"`

**Fix Applied:**
\`\`\`typescript
// OLD (WRONG):
isRegionalMarketing = roleName === "marketing-regional" && !isHeadOffice

// NEW (CORRECT):
isRegionalMarketing = roleName.includes("regional-marketing") && !isHeadOffice
\`\`\`

**Result:** Regional marketing staff NOW see 8 pest requests in their location ✅

---

### 2. Payment Reminders Access
**File:** `app/api/invoices/overdue/route.ts` (Lines 19-46)

**Problem:** Using old `role` column instead of `roles` table join + blocking regional marketing

**Fix Applied:**
\`\`\`typescript
// Added proper role join
const { data: userProfile } = await supabase
  .from("user_profiles")
  .select(`
    location_id, 
    department_id,
    roles!user_profiles_role_id_fkey(name, display_name),
    locations!user_profiles_location_id_fkey(name, type)
  `)

// Extract role name
const roleName = (userProfile.roles as any)?.name || ""

// Allow regional marketing
const isRegionalMarketing = roleName.includes("regional-marketing")
const hasAccess = isHeadOffice || isDirectorOrHOD || isRegionalMarketing
\`\`\`

**Status:** Code fixed but still returning 403. Need to verify actual role name in database.

---

## Current Status

### What's Working ✅
- Regional marketing can view pest requests in their location (8 requests showing)
- Pest requests API correctly filtering by location
- Role detection working for pest requests

### What Needs Investigation ⚠️
- Payment reminders still returning 403 for regional marketing
- Possible role name mismatch in database

---

## Next Steps

### Step 1: Verify Role Name in Database
Run this query in Supabase SQL Editor:
\`\`\`sql
SELECT 
  up.id,
  up.full_name,
  up.email,
  r.name as role_name,
  r.display_name
FROM user_profiles up
JOIN roles r ON up.role_id = r.id
WHERE up.email = 'kk@gmail.com';  -- Replace with actual regional marketing user email
\`\`\`

Expected result: `role_name` should be exactly `"regional-marketing"` or start with `"regional-marketing"`

### Step 2: Check if SQL Functions Exist
The permission check API is failing because SQL functions haven't been created yet. Run:
\`\`\`sql
SELECT proname, pg_get_functiondef(oid) 
FROM pg_proc 
WHERE proname LIKE '%can_generate_estimate%';
\`\`\`

If no results, **YOU MUST EXECUTE THE SQL SCRIPTS:**
1. `FIX_ESTIMATE_SCHEMA_ERRORS.sql`
2. `FIX_CHEMICALS_ACCESS_AND_SEED.sql`
3. `NOTIFY pgrst, 'reload schema';`

### Step 3: Test Again
After SQL scripts are executed:
1. Refresh browser (Ctrl+F5)
2. Login as regional marketing user
3. Try to:
   - View pest requests (should work - already works)
   - Generate estimates (should work after SQL execution)
   - Access payment reminders (should work after code fix)

---

## Code Changes Committed

**Commit:** `10ac5d6` - "fix: Allow regional marketing access to payment reminders and fix role name check"

**Files Changed:**
1. `app/api/invoices/overdue/route.ts` - Added regional marketing access
2. `app/api/pest-requests/route.ts` - Fixed role name check from "marketing-regional" to includes("regional-marketing")

**Pushed to GitHub:** ✅ Yes (main branch)

---

## Summary

**Regional Marketing Workflow Status:**

| Feature | Status | Notes |
|---------|--------|-------|
| View Pest Requests | ✅ WORKING | 8 requests showing in location |
| Generate Estimates | ⚠️ NEEDS SQL | Requires `FIX_ESTIMATE_SCHEMA_ERRORS.sql` execution |
| Payment Reminders | ⚠️ INVESTIGATING | Code fixed, testing role name |
| Update Card Requests | ✅ WORKING | Code already supports location-based access |

**Critical Action Required:**
Execute the SQL scripts in Supabase to enable estimate generation permissions!
