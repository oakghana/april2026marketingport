# Fix Assignment UUID Error

## Problem
When Eric Ansah tries to assign a meeting/card request, he gets error:
\`\`\`
Assignment Failed
invalid input syntax for type integer: "c4398a19-8eb0-4bf9-ae00-ec63257ef56d"
\`\`\`

## Root Cause
The `marketing_team_assignments` table columns for request IDs are currently set to `INTEGER` type, but the meeting/card/flight/hotel requests use `UUID` type for their IDs.

## Solution

### Run This SQL Script in Supabase SQL Editor:

**File:** `FIX_MARKETING_ASSIGNMENTS_COLUMN_TYPES.sql`

This script will:
1. ✅ Clear any existing assignment data (to avoid conversion errors)
2. ✅ Convert `meeting_request_id` from INTEGER → UUID
3. ✅ Convert `card_request_id` from INTEGER → UUID  
4. ✅ Convert `flight_request_id` from INTEGER → UUID
5. ✅ Convert `hotel_request_id` from INTEGER → UUID
6. ✅ Verify all column types are correct

### Steps:
1. Open Supabase Dashboard → SQL Editor
2. Copy entire `FIX_MARKETING_ASSIGNMENTS_COLUMN_TYPES.sql` file
3. Paste and click **Run**
4. Wait for: `✅ MARKETING ASSIGNMENTS COLUMN TYPES FIXED!`

### After Running:
Test assignment by:
1. Login as Eric Ansah (Head Office Marketing Head)
2. Go to any meeting request
3. Click "Assign to Team Member"
4. Select a staff member
5. Click "Assign Request"

Should now work without the UUID/integer error!

## Technical Details

### Before:
\`\`\`sql
meeting_request_id INTEGER  -- ❌ Wrong type
\`\`\`

### After:
\`\`\`sql
meeting_request_id UUID  -- ✅ Correct type
\`\`\`

This matches the type in `meeting_requests.id` (UUID), `card_requests.id` (UUID), etc.
