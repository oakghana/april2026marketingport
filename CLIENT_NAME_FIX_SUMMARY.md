# Client Name Display Fix - Estimates View

## Issue
The "Client" column in the Accounts module estimates view was showing "Unknown Client" for staff requests instead of displaying the staff member's name.

## Root Cause
The pest-control-estimates API was only fetching `client_name` from the pest_requests table, which is empty for staff-initiated requests. Staff requests store the requester's ID in the `requested_by` field, but the API wasn't resolving this to show the staff member's name.

## Solution Implemented

### Changes Made to `/app/api/pest-control-estimates/route.ts`

1. **Enhanced Pest Request Query** (Line ~99)
   - Added `requested_by` and `is_from_non_staff` fields to the pest request fetch
   - These fields help identify whether a request came from staff or an external client

2. **Extended User Profiles Fetching** (Line ~109-124)
   - Now fetches user profiles for BOTH estimate creators AND pest request requesters
   - Creates a combined list of user IDs to fetch all needed profiles in one query
   - Maps requester IDs from pest requests to get their full names

3. **Smart Client Name Display Logic** (Line ~157-165)
   \`\`\`typescript
   // Determine client name: use staff requester name if from staff, otherwise client_name
   const isFromStaff = pestRequest?.is_from_non_staff === false || !pestRequest?.is_from_non_staff
   const displayClientName = isFromStaff && requester?.full_name 
     ? `${requester.full_name} (Staff)` 
     : (pestRequest?.client_name || "Unknown Client")
   \`\`\`

## Result

### Before
- Staff requests showed: **"Unknown Client"**
- External client requests showed: **Client business name**

### After
- Staff requests now show: **"John Doe (Staff)"** ← Staff member's full name with (Staff) indicator
- External client requests show: **Client business name** ← No change
- Unknown cases still show: **"Unknown Client"** ← Fallback for edge cases

## Benefits

1. **Clear Identification**: Accounts staff can immediately identify which estimates are for internal staff requests vs external clients
2. **Better Tracking**: Staff names are visible for audit trails and reporting
3. **User-Friendly**: The "(Staff)" suffix clearly distinguishes internal requests
4. **Backward Compatible**: External client requests continue to work as before
5. **Robust Fallbacks**: Handles edge cases gracefully with "Unknown Client" fallback

## Technical Details

### Data Flow
1. API fetches estimates with `pest_request_id`
2. Fetches related pest requests with `requested_by` field
3. Fetches user profiles for all `requested_by` IDs
4. Maps requester UUIDs to full names
5. Applies display logic based on `is_from_non_staff` flag

### Performance
- Minimal impact: Added one field to existing pest_request query
- Efficient: User profiles fetched in batch (single query for all requesters)
- No N+1 queries: Uses Maps for O(1) lookups during enhancement

## Testing Recommendations

1. **Staff Request Test**
   - Create a pest request from staff module
   - Generate an estimate for it
   - Verify "Staff Name (Staff)" appears in accounts estimates view

2. **Client Request Test**
   - Create a pest request from client portal or for external client
   - Generate an estimate for it
   - Verify client business name appears in accounts estimates view

3. **Mixed Test**
   - View estimates list with both staff and client requests
   - Verify both types display correctly
   - Check sorting and filtering still work

## Related Files
- `/app/api/pest-control-estimates/route.ts` - Main API endpoint (modified)
- `/app/dashboard/invoices/raise/page.tsx` - Estimates view UI (uses API data)
- Database: `pest_requests` table with `requested_by`, `is_from_non_staff` columns
- Database: `user_profiles` table for staff names

## Deployment Notes
- ✅ Code changes committed and pushed to main
- ✅ No database migration required (uses existing columns)
- ✅ No breaking changes to API contract
- ✅ Backward compatible with existing data

## Commit
- **SHA**: 8b0064d
- **Message**: "Fix client name display: show staff requester name for staff requests in estimates view"
- **Branch**: main
- **Status**: Pushed to GitHub

---

**Date**: November 5, 2025  
**Developer**: AI Assistant  
**Module**: Accounts - Estimates View  
**Priority**: Medium - UX Improvement
