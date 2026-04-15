# Non-Staff Pest Request System - Implementation Summary

## Overview
Implemented a comprehensive system for handling pest control requests from non-staff users, with automatic routing to regional marketing teams and claim-based workflow management.

## Database Changes

### New Fields Added to `pest_requests` Table
1. **requester_email** (VARCHAR) - Email address for non-staff users
2. **facility_type** (VARCHAR) - Type of facility (residential, commercial, industrial, etc.)
3. **number_of_rooms** (INTEGER) - Number of rooms in the facility
4. **custom_location_name** (VARCHAR) - Custom location name for non-staff users
5. **gps_latitude** (DECIMAL) - GPS latitude coordinate
6. **gps_longitude** (DECIMAL) - GPS longitude coordinate
7. **assigned_location_id** (UUID FK) - Regional office assigned to handle the request
8. **claimed_by** (UUID FK) - Marketing user who claimed the request
9. **claimed_at** (TIMESTAMP) - When the request was claimed
10. **is_from_non_staff** (BOOLEAN) - Flag to identify non-staff requests

### SQL Migration Script
- File: `scripts/26-add-non-client-pest-request-fields.sql`
- Adds all new columns with appropriate indexes
- **MUST BE RUN IN SUPABASE** before the application will work correctly

## User Workflow

### Non-Staff User Flow
1. **Submit Request**:
   - Fill out email, facility details, location name
   - Select nearest QCC regional office
   - Optionally provide GPS coordinates
   - Request is marked as `is_from_non_staff = true`

2. **View Status**:
   - Can see their own requests only
   - Track progress and status updates

### Regional Marketing Flow
1. **View Requests**:
   - See unclaimed requests assigned to their location
   - See requests they have claimed
   - Badge notification shows count of unclaimed requests

2. **Claim Request**:
   - Click "Claim Request" button on unclaimed request
   - Once claimed, they become the exclusive handler
   - Other regional offices cannot see or edit claimed requests

3. **Process Request**:
   - Create estimates, assign services
   - Update status as work progresses

4. **Release Request** (optional):
   - If unable to handle, can release back to unclaimed pool

### Head Office Flow
1. **View All Requests**:
   - Can see all non-staff requests across all locations
   - View-only access for requests claimed by regional offices

2. **Monitor Progress**:
   - Track which regional offices are handling which requests
   - Ensure requests are being processed promptly

## API Endpoints

### `/api/pest-requests` (POST)
- Accepts new non-staff request fields
- Automatically sets `is_from_non_staff = true`
- Assigns to selected regional location

### `/api/pest-requests` (GET)
- Filters based on user role:
  - **Non-staff**: See only their requests
  - **Regional Marketing**: See requests assigned to their location + claimed by them
  - **Head Office**: See all requests

### `/api/pest-requests/non-staff-count` (GET)
- Returns count of unclaimed non-staff requests
- Filtered by location for regional users
- Used for badge notifications

### `/api/pest-requests/[id]/claim` (PATCH)
- Actions: "claim" or "release"
- **Claim**: Assigns request to current user
- **Release**: Makes request available again
- Enforces permission rules

## Frontend Components

### `components/requests/pest-control-form.tsx`
- Conditional rendering based on user role
- Staff users: Select existing location
- Non-staff users: Provide custom location details + select nearest office

### `app/dashboard/pest-requests/[id]/page.tsx`
- Added "Claim Request" and "Release Request" buttons
- Shows claimed status and claiming user
- Displays non-staff request details section
- View-only warning for head office on claimed requests

## Permission Rules

### Claiming Rules
1. **Can Claim**: Marketing users (regional or head office)
2. **Requirements**:
   - Request must be from non-staff (`is_from_non_staff = true`)
   - Request must not already be claimed
   - Regional users can only claim requests assigned to their location
3. **Effect of Claiming**:
   - Sets `claimed_by` to current user
   - Sets `claimed_at` to current timestamp
   - Sets `assigned_to` to current user

### Release Rules
1. **Can Release**:
   - User who claimed the request
   - Head office users (any claimed request)
2. **Effect of Releasing**:
   - Clears `claimed_by` field
   - Clears `claimed_at` field
   - Keeps `assigned_to` field intact

### Visibility Rules
1. **Non-staff users**: See only their own requests
2. **Regional marketing**:
   - Unclaimed requests assigned to their location
   - Requests they have claimed
   - **Cannot see**: Requests claimed by other regional offices
3. **Head office**:
   - All requests (unclaimed and claimed)
   - View-only for requests claimed by regional offices

## Badge Notification System

### Implementation Points
1. **Count API**: `/api/pest-requests/non-staff-count`
2. **Display Location**: Navigation sidebar (to be integrated)
3. **Updates**: Real-time or on page refresh
4. **Calculation**:
   - Regional: Count of unclaimed requests for their location
   - Head Office: Total unclaimed requests across all locations

## Integration Checklist

### Required Before Testing
- [ ] Run SQL migration script in Supabase
- [ ] Verify all columns exist in pest_requests table
- [ ] Test non-staff user registration/login
- [ ] Configure regional marketing users with correct locations

### Testing Scenarios
1. **Non-staff submission**: Create request with all fields
2. **Regional claim**: Regional user claims request
3. **Head office view**: Verify view-only access
4. **Badge count**: Check notification counts
5. **Release flow**: Release and re-claim request

## Files Modified

### SQL Scripts
- `scripts/26-add-non-client-pest-request-fields.sql` (NEW)

### API Routes
- `app/api/pest-requests/route.ts` (MODIFIED - GET/POST)
- `app/api/pest-requests/non-staff-count/route.ts` (NEW)
- `app/api/pest-requests/[id]/claim/route.ts` (NEW)
- `app/api/pest-control-estimates/route.ts` (MODIFIED - FK fix)

### Components
- `components/requests/pest-control-form.tsx` (MODIFIED)

### Pages
- `app/dashboard/pest-requests/[id]/page.tsx` (MODIFIED)

## Next Steps

1. **Run SQL Migration**: Execute `26-add-non-client-pest-request-fields.sql` in Supabase
2. **Integrate Badge**: Add badge component to navigation sidebar
3. **RLS Policies**: Update row-level security policies if needed
4. **Testing**: Full end-to-end testing with different user roles
5. **Documentation**: Update user guides for regional marketing teams

## Security Considerations

- ✅ Permission checks at API level
- ✅ Role-based filtering in queries
- ✅ Claim ownership validation
- ⚠️ RLS policies should be updated to match new access patterns
- ⚠️ Consider rate limiting for claim/release actions

## Performance Notes

- Separate count API reduces overhead on main listing
- Indexes added for email, facility_type, assigned_location_id, claimed_by
- Consider caching badge counts for high-traffic scenarios
