# Regional Manager Location Filtering Implementation

## Overview
Regional Managers (HOD role at regional locations) now only see requests from their specific location, not all locations.

## Changes Made

### 1. Pest Requests API (`app/api/pest-requests/route.ts`)
**What Changed:**
- Added `isRegionalManager` detection: `roleName === "hod" && locationType !== "head-office"`
- Regional managers now have location filtering applied: `query.eq("location_id", userLocationId)`
- Removed "hod" from the list of roles that only see their own requests
- Regional managers see ALL requests from their location
- Head office HOD still sees all locations

**Logic:**
\`\`\`typescript
const isRegionalManager = actualRoleName === "hod" && userLocationType !== "head-office"

if ((isRegionalMarketing || isRegionalManager) && userLocationId) {
  query = query
    .eq("location_id", userLocationId)
    .not("location_id", "is", null)
}

// Staff/accounts/client/non-staff see only their own requests
// Regional managers see ALL from their location
if (["staff", "non-staff", "client", "accounts"].includes(actualRoleName)) {
  query = query.eq("requested_by", actualUserId)
}
\`\`\`

### 2. Meeting Requests API (`app/api/meeting-requests/route.ts`)
**What Changed:**
- Added `isRegionalManager` detection: `roleName === "hod" && locationType !== "head-office"`
- Regional managers filtered by `location_id` in meeting_requests table
- Removed "hod" from roles that only see their own requests
- Fixed duplicate select clause bug

**Logic:**
\`\`\`typescript
const isRegionalManager = roleName === "hod" && locationType !== "head-office"

if ((isRegionalMarketing || isRegionalManager) && userLocationId) {
  query = query.eq("location_id", userLocationId)
}

// Staff/accounts/client/non-staff see only their own requests
if (["staff", "accounts", "client", "non-staff"].includes(roleName)) {
  query = query.eq("requested_by", authUser.id)
}
\`\`\`

### 3. Card Requests API (`app/api/card-requests/route.ts`)
**What Changed:**
- Added location and location type to user profile query
- Added `isRegionalManager` detection
- Regional managers filtered by requester's location via join
- Removed "hod" from roles that only see their own requests

**Logic:**
\`\`\`typescript
const isRegionalManager = roleName === "hod" && locationType !== "head-office"

if ((isRegionalMarketing || isRegionalManager) && userLocationId) {
  query = query.eq("requester.locations.id", userLocationId)
}

// Staff/accounts/client/non-staff see only their own requests
if (["staff", "accounts", "client", "non-staff"].includes(roleName)) {
  query = query.eq("requested_by", authUser.id)
}
\`\`\`

## Access Control Rules

### Regional Manager (HOD at Regional Location)
- ✅ See ALL pest requests from their location
- ✅ See ALL meeting requests from their location
- ✅ See ALL card requests from their location
- ❌ Cannot see requests from other regions
- ❌ Cannot see head office requests
- ✅ Can approve requests from their location

### Head Office HOD
- ✅ See ALL requests from ALL locations
- ✅ No location filtering applied

### Regional Marketing
- ✅ See ALL requests from their location
- ❌ Cannot see other locations

### Staff/Non-Staff/Client/Accounts
- ✅ See only their own requests
- ❌ Cannot see other users' requests

## Database Requirements

All three request tables must have location tracking:

1. **pest_requests**: Has `location_id` column ✅
2. **meeting_requests**: Has `location_id` column ✅
3. **card_requests**: Location tracked via requester's profile ✅

## Testing Checklist

- [ ] Regional Manager at Tema Port only sees Tema Port pest requests
- [ ] Regional Manager at Tema Port only sees Tema Port meeting requests
- [ ] Regional Manager at Tema Port only sees Tema Port card requests
- [ ] Regional Manager cannot see head office requests
- [ ] Regional Manager cannot see other regional office requests
- [ ] Head office HOD sees all requests from all locations
- [ ] Regional marketing sees only their location's requests
- [ ] Staff users only see their own requests

## User Impact

**Before Fix:**
- Regional Managers could see requests from ALL locations
- Privacy concern: Access to requests outside their jurisdiction
- Confusion: Too many requests to manage

**After Fix:**
- Regional Managers only see requests from THEIR location
- Better data isolation and security
- Cleaner, more focused request lists
- Regional Managers can still approve ALL requests at their location

## Example Scenario

**User:** OHEMENG APPIAH KWAKU  
**Role:** Regional Manager (HOD)  
**Location:** Tema Port (Regional Office)

**Before:**
- Sees pest requests from Accra, Kumasi, Takoradi, Tema Port, etc.
- Overwhelming number of requests from all regions

**After:**
- Sees ONLY pest requests from Tema Port
- Sees ONLY meeting requests from Tema Port
- Sees ONLY card requests from Tema Port (where requester is at Tema Port)
- Can approve all Tema Port requests
- Clean, location-specific view

## Related Files Modified

1. `app/api/pest-requests/route.ts`
2. `app/api/meeting-requests/route.ts`
3. `app/api/card-requests/route.ts`

## Date Implemented
November 7, 2025
