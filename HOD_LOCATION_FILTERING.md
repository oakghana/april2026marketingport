# HOD Approval - Department AND Location Filtering

## Critical Update: Strict Location-Based Approval

### What Changed
The HOD approval system now enforces **strict department AND location matching**. An HOD can ONLY approve requests from staff who are in:
1. **Same Department** as the HOD
2. **Same Location/Region** as the HOD

### Why This Matters
Previously, the system only checked department matching. Now, if you have multiple HODs for the same department across different locations (e.g., Finance in Accra, Finance in Kumasi), each HOD will ONLY see requests from their specific location.

## Implementation Details

### API Endpoint: `/api/hod-approvals`
New dedicated endpoint that:
- Gets HOD's `department_id` and `location_id` from user profile
- Filters ALL request types by BOTH fields
- Returns only matching requests

### Query Logic
\`\`\`typescript
// For each request type (pest, meeting, card):
.eq("department_id", hod_department_id)
.eq("location_id", hod_location_id)
.eq("status", "pending")
.is("hod_approved", null)
.eq("is_from_non_staff", false) // Staff requests only
\`\`\`

### UI Updates
- HOD Approvals page now shows "Location" column
- Displays location name and region
- Description updated to clarify "in your location"

### Count Badge Updates
Notification count API (`/api/notifications/counts`) now filters by:
- `department_id` = HOD's department
- `location_id` = HOD's location

## Example Scenarios

### Scenario 1: Multiple HODs, Same Department
**Setup:**
- Finance Department exists in 3 locations
- HOD-Accra: Finance Dept, Accra Office
- HOD-Kumasi: Finance Dept, Kumasi Office
- HOD-Takoradi: Finance Dept, Takoradi Office

**Request Flow:**
- Staff member in Finance-Accra creates pest request
- **ONLY** HOD-Accra sees the request
- HOD-Kumasi and HOD-Takoradi do NOT see it

### Scenario 2: Same HOD, Multiple Departments
**Setup:**
- HOD manages both Finance and Admin in Accra
- HOD profile: Accra Office location

**Request Flow:**
- Finance staff in Accra: HOD sees it (same dept, same location)
- Admin staff in Accra: HOD sees it (same dept, same location)
- Finance staff in Kumasi: HOD does NOT see it (different location)

### Scenario 3: Non-Staff Requests
**Setup:**
- Non-staff user creates request

**Request Flow:**
- Request bypasses HOD approval entirely
- Goes directly to Marketing module
- No HOD filtering applied

## Files Modified

1. **`app/api/hod-approvals/route.ts`** (NEW)
   - Dedicated endpoint for HOD approvals
   - Filters by department_id AND location_id
   - Returns pest, meeting, and card requests

2. **`app/dashboard/hod-approvals/page.tsx`**
   - Updated to use new API endpoint
   - Added Location column to table
   - Updated descriptions

3. **`app/api/notifications/counts/route.ts`**
   - Updated HOD count query
   - Added location_id filter
   - Changed from single department check to department + location

4. **`HOD_APPROVAL_SYSTEM.md`**
   - Updated documentation
   - Added location filtering details
   - Added examples

## Database Requirements

The following columns must exist:
- `pest_requests.department_id`
- `pest_requests.location_id`
- `meeting_requests.department_id`
- `meeting_requests.location_id`
- `card_requests.department_id`
- `card_requests.location_id`
- `user_profiles.department_id`
- `user_profiles.location_id`

## Testing Checklist

- [ ] HOD in Accra Finance only sees Accra Finance requests
- [ ] HOD in Kumasi Finance only sees Kumasi Finance requests
- [ ] Location column displays correctly in table
- [ ] Region displays under location name
- [ ] Count badge reflects location-filtered requests
- [ ] Approval/rejection works correctly
- [ ] Marketing module receives approved requests
- [ ] Non-staff requests bypass HOD approval

## Migration Notes

No database migration required - only logic changes.

Existing requests with `department_id` but NULL `location_id` will NOT appear in HOD approvals until:
1. Request is updated with valid location_id, OR
2. Staff member's profile has valid location_id

## Edge Cases Handled

1. **Missing department_id**: Request not shown to any HOD
2. **Missing location_id**: Request not shown to any HOD
3. **HOD with NULL department**: HOD sees no requests
4. **HOD with NULL location**: HOD sees no requests
5. **Non-staff requests**: Bypass HOD approval (no filtering)
