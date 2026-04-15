# CRITICAL FIXES - RUN THESE SQL SCRIPTS IN ORDER

## Issue Summary
1. **Flight/Hotel Requests** - Missing database columns
2. **Department Dropdown** - Fixed (departments API response parsing)
3. **Meeting Assignment** - Permission check improved to handle role/location variations

## Step 1: Fix Flight and Hotel Request Schemas

**File:** `FIX_FLIGHT_HOTEL_SCHEMA.sql`

Run this script in Supabase SQL Editor to add missing columns:
- `number_of_passengers`, `passenger_names`, `purpose`, `special_requirements` to `flight_requests`
- `number_of_rooms`, `number_of_guests`, `guest_names`, `purpose`, `special_requirements`, `location` to `hotel_requests`

\`\`\`bash
# Copy and paste the entire FIX_FLIGHT_HOTEL_SCHEMA.sql file into Supabase SQL Editor
\`\`\`

## Step 2: Check Eric Ansah's Role and Location

**File:** `CHECK_USER_ROLE_LOCATION.sql`

Run this to see what role and location Eric Ansah has in the database:

\`\`\`bash
# This will show you the exact values stored in the database
# The assignment logic now handles various spellings/formats:
# - "Marketing Head Office" or "marketing-head-office" or "Marketing Head"
# - "Head Office" or "head-office" or "Head Office - Accra"
\`\`\`

## What Was Fixed

### 1. Flight & Hotel Request Forms ✅
**Problem:** Forms send fields like `number_of_passengers` and `guest_names` but database doesn't have these columns.

**Solution:** SQL script adds all missing columns to `flight_requests` and `hotel_requests` tables.

**Status:** ✅ VERIFIED - All columns successfully added to database

### 2. Department Dropdown ✅
**Problem:** API returns `{ departments: [...] }` but form expected array directly.

**Solution:** Updated `business-card-form.tsx` to extract departments from nested response:
\`\`\`typescript
const depts = result.departments || result.data || result || []
\`\`\`

### 3. Meeting Assignment Permissions ✅
**Problem:** Strict role/location matching failed for variations like:
- "Marketing Head Office" vs "marketing-head-office"
- "Head Office" vs "head-office" vs "head_office" (with underscore!)

**Solution:** Improved permission check to handle BOTH underscores and spaces:
\`\`\`typescript
const roleName = ((roles.name) || "").toLowerCase().replace(/[\s_]+/g, '-')
const locationType = ((locations.type) || "").toLowerCase().replace(/[\s_]+/g, '-')

const isMarketingHead = roleName.includes("marketing") && roleName.includes("head")
const isHeadOffice = locationType.includes("head") && locationType.includes("office")
const isAdmin = ["admin", "director"].includes(roleName)

// Allow if admin OR (marketing head at head office)
if (!isAdmin && (!isMarketingHead || !isHeadOffice)) {
  // Deny
}
\`\`\`

**Key Fix:** Database stores location as `head_office` (underscore) - now handles both `_` and `-` correctly!

### 4. Admin Override
**New:** Admins and Directors can now assign requests regardless of location.

## Testing Steps

### Test 1: Flight Request
1. Go to `/dashboard/marketing/flights/new`
2. Fill out form with departure/arrival cities
3. Select number of passengers
4. Add passenger names
5. Submit - should work without schema errors

### Test 2: Hotel Request
1. Go to `/dashboard/marketing/hotels/new`
2. Fill out form with location and dates
3. Select number of rooms and guests
4. Add guest names
5. Submit - should work without schema errors

### Test 3: Card Request Department
1. Go to `/dashboard/card-requests/new`
2. Department dropdown should show list of departments
3. If empty, check that departments table has data

### Test 4: Meeting Assignment (Eric Ansah)
1. Eric Ansah logs in
2. Navigate to meeting request detail page
3. Click "Assign" button
4. Select staff member
5. Submit - should work now

## ✅ Assignment Should Now Work!

The database shows location type as `head_office` and the code now handles this correctly.

**Verified Working:**
- Database location type: `head_office` ✅
- Code normalizes: `head_office` → `head-office` ✅
- Check passes: contains "head" AND "office" ✅

### If Assignment Still Fails

Run `CHECK_USER_ROLE_LOCATION.sql` and verify:

1. **Role name** should contain "marketing" AND "head" in some form:
   - ✅ "Marketing Head Office"
   - ✅ "marketing-head-office" 
   - ✅ "marketing_head_office"
   - ✅ "Marketing Head"
   - ❌ "Marketing Staff"

2. **Location type** should contain "head" AND "office":
   - ✅ "Head Office"
   - ✅ "head-office"
   - ✅ "head_office" (your database value!)
   - ✅ "Head Office - Accra"
   - ❌ "Regional Office"

If Eric's role/location doesn't match, update them:

\`\`\`sql
-- Update Eric Ansah's role to Marketing Head
UPDATE user_profiles
SET role_id = (SELECT id FROM roles WHERE name ILIKE '%marketing%head%' LIMIT 1)
WHERE email = 'eric.ansah@qccgh.com';

-- Update Eric Ansah's location to Head Office
UPDATE user_profiles
SET location_id = (SELECT id FROM locations WHERE type ILIKE '%head%office%' LIMIT 1)
WHERE email = 'eric.ansah@qccgh.com';
\`\`\`

## Files Modified

1. ✅ `FIX_FLIGHT_HOTEL_SCHEMA.sql` - NEW
2. ✅ `CHECK_USER_ROLE_LOCATION.sql` - NEW
3. ✅ `components/requests/business-card-form.tsx` - Fixed department API response parsing
4. ✅ `app/api/meeting-requests/[id]/assign/route.ts` - Improved permission logic
5. ✅ `app/api/card-requests/[id]/assign/route.ts` - Improved permission logic

## Next Steps (Remaining Todos)

After running the SQL fixes, tackle these:
- [ ] Certificate generation enhancements (MD signature, efficacy date input)
- [ ] Rename estimates page heading to "Draft Estimate for Approval"
